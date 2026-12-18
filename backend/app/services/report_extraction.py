"""Read soil values from the text layer of a PDF report.

Only digital PDFs with a text layer are read. There is no OCR: images and
scanned PDFs return no values, and the farmer enters those values by hand.
"""

from __future__ import annotations

import io
import re

from pypdf import PdfReader

from app.data.crops import SOIL_TYPES

MAX_PAGES = 20
ACRE_TO_HECTARE = 2.47105
_MAX_TABLE_GAP = 8  # lines allowed between a table header and its numbers

FIELD_RANGES: dict[str, tuple[float, float]] = {
    "nitrogen": (0, 300),
    "phosphorus": (0, 300),
    "potassium": (0, 400),
    "ph": (3, 10),
    "temperature": (-10, 55),
    "humidity": (0, 100),
    "rainfall": (0, 5000),
}

# Word patterns for each value, used for "label : value" lines.
FIELD_PATTERNS: dict[str, tuple[str, ...]] = {
    "nitrogen": (
        r"(?:available\s+)?nitrogen(?:\s*\(\s*n\s*\))?",
        r"(?<![a-z0-9])n(?![a-z0-9])",
    ),
    "phosphorus": (
        r"(?:available\s+)?phosphor(?:us|ous)(?:\s*\(\s*p(?:\s*2\s*o\s*5)?\s*\))?",
        r"(?<![a-z0-9])p(?![a-z0-9])(?!\s*2\s*o\b)",
    ),
    "potassium": (
        r"(?:available\s+)?pott?assium(?:\s*\(\s*k(?:\s*2\s*o)?\s*\))?",
        r"(?<![a-z0-9])k(?![a-z0-9])(?!\s*2\s*o\b)",
    ),
    "ph": (r"(?:soil\s+)?ph\b",),
    "temperature": (
        r"(?:(?:average|mean|annual)\s+)?temperature\b",
        r"\btemp\b",
    ),
    "humidity": (
        r"(?:relative\s+)?humidity\b",
        r"\brh\b",
    ),
    "rainfall": (
        r"(?:(?:annual|average|seasonal|total)\s+)?rainfall\b",
        r"(?:(?:annual|average|seasonal|total)\s+)?rain\b",
    ),
}

# Column labels found in soil report tables. Columns that are not extracted
# (EC, OC, calcium, ...) stay in the list so N, P, K and pH line up with the
# right numbers.
COLUMN_LABEL_PATTERNS: dict[str, tuple[str, ...]] = {
    "ph": FIELD_PATTERNS["ph"],
    "ec": (r"\bec(?:\s*\(?\s*ds\s*/?\s*m(?:\s*-?\s*1)?\s*\)?)?",),
    "oc": (r"\borganic\s+carbon\b", r"\boc\b"),
    "nitrogen": FIELD_PATTERNS["nitrogen"],
    "phosphorus": FIELD_PATTERNS["phosphorus"],
    "potassium": FIELD_PATTERNS["potassium"],
    "calcium": (r"\bcalcium\b", r"\bca\b"),
    "magnesium": (r"\bmagnesium\b", r"\bmg\b"),
    "sulphur": (r"\bsulphur\b", r"\bsulfur\b", r"\bs\b"),
    "copper": (r"\bcopper\b", r"\bcu\b"),
    "zinc": (r"\bzinc\b", r"\bzn\b"),
    "manganese": (r"\bmanganese\b", r"\bmn\b"),
    "iron": (r"\biron\b", r"\bfe\b"),
    "boron": (r"\bboron\b", r"\bb\b"),
    "lead": (r"\blead\b", r"\bpb\b"),
    "cadmium": (r"\bcadmium\b", r"\bcd\b"),
    "chromium": (r"\bchromium\b", r"\bcr\b"),
    "nickel": (r"\bnickel\b", r"\bni\b"),
    "lime": (r"\blime(?:\s+status)?\b",),
    "texture": (r"\btexture\b",),
}

_COLUMN_PATTERNS = tuple(
    (re.compile(pattern, re.IGNORECASE), key)
    for key, patterns in COLUMN_LABEL_PATTERNS.items()
    for pattern in patterns
)
_ALL_LABELS_RE = re.compile(
    "|".join(f"(?:{pattern})" for patterns in FIELD_PATTERNS.values() for pattern in patterns),
    re.IGNORECASE,
)

_NUMBER_RE = re.compile(r"-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?")
_PARENTHETICAL_RE = re.compile(r"\([^)]*\)")
_WATER_UNIT_RE = re.compile(r"m\.?\s*eq|eq\s*/\s*(?:lit|l)\b", re.IGNORECASE)
_HEADER_UNIT_RE = re.compile(
    r"ds\s*/?\s*m(?:\s*-?\s*1)?|1\s*:\s*2\.5|p\s*2\s*o\s*5|k\s*2\s*o", re.IGNORECASE
)
_ACRE_RE = re.compile(r"kg\s*/\s*(?:ac|acre)\b|kg\s+per\s+acre\b", re.IGNORECASE)
_HECTARE_RE = re.compile(r"kg\s*/\s*ha\b|kg\s+per\s+hectare\b", re.IGNORECASE)
# Tamil cards print the unit as "(கிலோ / ஏக்கர்)". The PDF font leaves some glyphs
# unmapped, but the Tamil letter "ஏ" (first letter of ஏக்கர், acre) survives on
# most extractors, so a parenthesised Tamil unit with "/" and "ஏ" after it means acre.
_TAMIL_UNIT_RE = re.compile(r"\([^)]*/[^)]*\)")
_TAMIL_CHAR_RE = re.compile(r"[\u0b80-\u0bff]")
_SOIL_TYPE_RE = re.compile(
    r"\b(?:soil[ \t]*(?:type|texture)|type[ \t]+of[ \t]+soil)[ \t]*[:\-–]?[ \t]*([A-Za-z][A-Za-z .'-]{1,60})",
    re.IGNORECASE,
)
_PLACE_PATTERNS: dict[str, tuple[re.Pattern[str], ...]] = {
    "district": (
        re.compile(r"\b(?:district|dist\.?)[ \t]*[:\-–][ \t]*([A-Za-z][A-Za-z .'-]{1,60})", re.IGNORECASE),
        re.compile(r"\b(?:district|dist\.?)[ \t]+([A-Z][A-Za-z .'-]{1,60})"),
    ),
    "state": (
        re.compile(r"\bstate[ \t]*[:\-–][ \t]*([A-Za-z][A-Za-z .'-]{1,60})", re.IGNORECASE),
        re.compile(r"\bstate[ \t]+([A-Z][A-Za-z .'-]{1,60})"),
    ),
}
_UNIT_TOKENS = {"kg/ha", "kg/ac", "kg/acre", "ppm", "%", "mg/kg", "ds/m", "kg", "ha", "acre", "w%", "oc%"}


class InvalidPdfError(ValueError):
    """The uploaded bytes are not a PDF that can be opened."""


class EncryptedPdfError(ValueError):
    """The PDF needs a password, so its text cannot be read."""


def _numbers(segment: str) -> list[float]:
    cleaned = _PARENTHETICAL_RE.sub(" ", segment)
    values: list[float] = []
    for match in _NUMBER_RE.finditer(cleaned):
        try:
            values.append(float(match.group(0).replace(",", "")))
        except ValueError:  # pragma: no cover - the regex only matches numbers
            continue
    return values


def _in_range(field: str, value: float) -> bool:
    low, high = FIELD_RANGES[field]
    return low <= value <= high


def _first_in_range(field: str, segment: str) -> float | None:
    for value in _numbers(segment):
        if _in_range(field, value):
            return value
    return None


def _segment_after(line: str, end: int) -> str:
    rest = line[end : end + 40]
    next_label = _ALL_LABELS_RE.search(rest)
    if next_label:
        rest = rest[: next_label.start()]
    return rest


def _leading_numbers(line: str) -> list[float]:
    numbers: list[float] = []
    for token in line.split():
        raw = token.rstrip(",;")
        if not re.fullmatch(r"-?\d[\d,]*(?:\.\d+)?", raw):
            break
        numbers.append(float(raw.replace(",", "")))
    return numbers


def _value_from_lines(lines: list[str], field: str) -> float | None:
    for index, line in enumerate(lines):
        if not line:
            continue
        for pattern in FIELD_PATTERNS[field]:
            for match in re.finditer(pattern, line, re.IGNORECASE):
                segment = _segment_after(line, match.end())
                if _WATER_UNIT_RE.search(segment):
                    continue
                value = _first_in_range(field, segment)
                if value is not None:
                    return value
                # A label alone on its line, with the value on the next line.
                if not line[: match.start()].strip():
                    following = next((item for item in lines[index + 1 :] if item), "")
                    if following and _leading_numbers(following):
                        value = _first_in_range(field, following)
                        if value is not None:
                            return value
    return None


def _is_label_token(line: str) -> bool:
    return any(pattern.fullmatch(line) for pattern, _ in _COLUMN_PATTERNS)


def _column_labels(line: str) -> list[str]:
    """Column keys in a table header line, in reading order."""
    if re.search(r"\d", _HEADER_UNIT_RE.sub("", line)):
        return []
    matches: list[tuple[int, int, str]] = []
    for pattern, key in _COLUMN_PATTERNS:
        for match in pattern.finditer(line):
            matches.append((match.start(), match.end(), key))
    matches.sort(key=lambda item: (item[0], -(item[1] - item[0])))
    labels: list[str] = []
    last_end = -1
    for start, end, key in matches:
        if start < last_end:
            continue  # keep the longer label, e.g. "Nitrogen (N)" over "(N)"
        labels.append(key)
        last_end = end
    if not labels:
        return []
    if len(labels) == 1:
        return labels if _is_label_token(line) else []
    if len(line.split()) == 1:
        return []  # a glued heading such as "SOILTESTREPORTFORAvailableN,P&K"
    return labels


def _is_unit_token(line: str) -> bool:
    lowered = line.lower().replace(" ", "")
    return lowered in _UNIT_TOKENS or (line.startswith("(") and line.endswith(")"))


def _table_values(lines: list[str]) -> dict[str, float]:
    """Read a table: a row of column labels followed by a row of numbers.

    Handles labels on one line ("N  P  K  pH") and PDFs that put each table
    cell on its own line (one label or one number per line).
    """
    values: dict[str, float] = {}
    columns: list[str] = []
    numbers: list[float] = []
    gap = 0

    def flush() -> None:
        nonlocal columns, numbers, gap
        for column, number in zip(columns, numbers):
            if column in FIELD_RANGES and _in_range(column, number):
                values.setdefault(column, number)
        columns, numbers, gap = [], [], 0

    for line in lines:
        if not line:
            continue
        data = _leading_numbers(line)
        if data and columns:
            numbers.extend(data)
            continue
        if numbers:
            flush()
        labels = _column_labels(line)
        if labels:
            columns.extend(labels)
            gap = 0
            continue
        if _is_unit_token(line):
            continue
        if columns:
            gap += 1
            if gap > _MAX_TABLE_GAP:
                columns, gap = [], 0
    flush()
    return values


def parse_soil_values(text: str) -> dict[str, float]:
    """Return the soil and climate values found in the report text."""
    lines = [line.strip() for line in text.replace("\u00a0", " ").splitlines()]
    values: dict[str, float] = {}
    # Table layouts first: they are more specific than loose label matches.
    for field, value in _table_values(lines).items():
        values.setdefault(field, value)
    for field in FIELD_RANGES:
        if field in values:
            continue
        value = _value_from_lines(lines, field)
        if value is not None:
            values[field] = value
    return values


def _read_pdf_text(data: bytes) -> tuple[str, int]:
    try:
        reader = PdfReader(io.BytesIO(data))
    except Exception as exc:
        raise InvalidPdfError("The file is not a valid PDF.") from exc

    if reader.is_encrypted:
        try:
            unlocked = reader.decrypt("")
        except Exception as exc:
            raise EncryptedPdfError("The PDF is password protected.") from exc
        if not unlocked:
            raise EncryptedPdfError("The PDF is password protected.")

    try:
        page_count = len(reader.pages)
    except Exception as exc:
        raise InvalidPdfError("The file is not a valid PDF.") from exc

    texts: list[str] = []
    for page in reader.pages[:MAX_PAGES]:
        try:
            texts.append(page.extract_text() or "")
        except Exception:
            texts.append("")
    return "\n".join(texts), page_count


def _has_tamil_acre(text: str) -> bool:
    for match in _TAMIL_UNIT_RE.finditer(text):
        before, _, after = match.group(0).partition("/")
        if (
            _TAMIL_CHAR_RE.search(before)
            and _TAMIL_CHAR_RE.search(after)
            and "\u0b8f" in after  # ஏ, the first letter of ஏக்கர் (acre)
        ):
            return True
    return False


def _uses_acre(text: str) -> bool:
    if _HECTARE_RE.search(text):
        return False
    return bool(_ACRE_RE.search(text)) or _has_tamil_acre(text)


def _place_name(text: str, field: str) -> str | None:
    for pattern in _PLACE_PATTERNS[field]:
        match = pattern.search(text)
        if not match:
            continue
        value = match.group(1).strip(" .-–")
        if len(value) < 2:
            continue
        if value.isupper():
            value = value.title()
        return value[:120]
    return None


def _soil_type(text: str) -> str | None:
    match = _SOIL_TYPE_RE.search(text)
    if not match:
        return None
    printed = match.group(1).lower()
    matches = [
        name for name in SOIL_TYPES if re.search(rf"\b{re.escape(name.lower())}\b", printed)
    ]
    return matches[0] if len(matches) == 1 else None


def convert_acre_values(values: dict[str, float], text: str) -> tuple[dict[str, float], list[str]]:
    """Convert N, P, K from kg/acre to kg/ha when the report uses acre units."""
    converted: list[str] = []
    if not values or not _uses_acre(text):
        return values, converted
    for field in ("nitrogen", "phosphorus", "potassium"):
        if field not in values:
            continue
        converted_value = round(values[field] * ACRE_TO_HECTARE, 2)
        if _in_range(field, converted_value):
            values[field] = converted_value
            converted.append(field)
        else:
            del values[field]
    return values, converted


def extract_soil_values(data: bytes) -> dict:
    """Read a PDF and return the values found in its text layer."""
    text, pages = _read_pdf_text(data)
    has_text = bool(text.strip())
    values = parse_soil_values(text) if has_text else {}
    values, converted = convert_acre_values(values, text)
    return {
        "values": values,
        "found": [field for field in FIELD_RANGES if field in values],
        "missing": [field for field in FIELD_RANGES if field not in values],
        "converted": converted,
        "district": _place_name(text, "district") if has_text else None,
        "state": _place_name(text, "state") if has_text else None,
        "soil_type": _soil_type(text) if has_text else None,
        "pages": pages,
        "has_text": has_text,
    }
