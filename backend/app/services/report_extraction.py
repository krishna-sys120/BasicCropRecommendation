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
_SOIL_CONDITION_RE = re.compile(
    r"\b(?:soil[ \t]+)?(?:condition|drainage)\b[ \t]*[:\-–]?[ \t]*"
    r"([A-Za-z][A-Za-z -]{1,60})",
    re.IGNORECASE,
)
_SOIL_CONDITION_LABEL_RE = re.compile(
    r"^\s*(?:soil\s+)?(?:condition|drainage)\b\s*[:\-–]?\s*$",
    re.IGNORECASE,
)
# Canonical condition names used by the form, with the text each can match.
_SOIL_CONDITION_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("Moderately drained", re.compile(r"\bmoderately[ -]+(?:well[ -]+)?drained\b")),
    ("Well drained", re.compile(r"\bwell[ -]+drained\b")),
    ("Poorly drained", re.compile(r"\bpoorly[ -]+drained\b")),
    ("Waterlogged", re.compile(r"\bwater[ -]?logged\b")),
    ("Dry", re.compile(r"\bdry\b")),
)
# Letters in Latin and the four Indian scripts used by the app. Some cards print
# the district and state in the local language.
_PLACE_LETTER = r"A-Za-z\u0900-\u0CFF"
_PLACE_VALUE_START = r"(?:(?-i:[A-Z])|[\u0900-\u0CFF])"
_PLACE_LABELS: dict[str, str] = {
    "district": r"(?:district|distt\.?|dist\.?|जिला|மாவட்டம்|ಜಿಲ್ಲೆ|జిల్లా)",
    "state": r"(?:state|राज्य|மாநிலம்|ರಾಜ್ಯ|రాష్ట్రం)",
}
_PLACE_PATTERNS: dict[str, tuple[re.Pattern[str], ...]] = {
    "district": (
        re.compile(
            rf"\b{_PLACE_LABELS['district']}(?:[ \t]+name)?[ \t]*[:\-–][ \t]*([{_PLACE_LETTER}][{_PLACE_LETTER} .'-]{{0,60}})",
            re.IGNORECASE,
        ),
        re.compile(
            rf"\b{_PLACE_LABELS['district']}(?:[ \t]+name)?[ \t]+({_PLACE_VALUE_START}[{_PLACE_LETTER} .'-]{{0,60}})",
            re.IGNORECASE,
        ),
    ),
    "state": (
        re.compile(
            rf"\b{_PLACE_LABELS['state']}(?:[ \t]+name)?[ \t]*[:\-–][ \t]*([{_PLACE_LETTER}][{_PLACE_LETTER} .'-]{{0,60}})",
            re.IGNORECASE,
        ),
        re.compile(
            rf"\b{_PLACE_LABELS['state']}(?:[ \t]+name)?[ \t]+({_PLACE_VALUE_START}[{_PLACE_LETTER} .'-]{{0,60}})",
            re.IGNORECASE,
        ),
    ),
}
# Without a colon, the value must start with a capital letter or an Indian
# script letter, so prose such as "the district is ..." does not match.
# A place value ends at another report field, a column break, a comma or a digit.
_PLACE_STOP_RE = re.compile(
    r"\s+(?:state|district|distt\.?|dist\.?|village|vill\.?|taluka|tehsil|block|farmer|name"
    r"|soil|mobile|phone|aadhaar|account|scheme|plot|survey|sample|lab|testing|date|year"
    r"|season|crop|pin|pincode|farm|location|test)\b",
    re.IGNORECASE,
)
_PLACE_WORD_RE = re.compile(r"^(?:name|test|farm|location)\b", re.IGNORECASE)
_KNOWN_STATES = (
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
    "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
    "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
    "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands",
    "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
    "Ladakh", "Lakshadweep", "Puducherry",
)
_STATE_NAMES_RE = re.compile(
    r"\b(" + "|".join(re.escape(name) for name in sorted(_KNOWN_STATES, key=len, reverse=True)) + r")\b",
    re.IGNORECASE,
)
_DISTRICT_PROSE_RE = re.compile(
    r"\b([A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+){0,2})[ \t]+district\b",
)
_PLACE_LABEL_LINE: dict[str, re.Pattern[str]] = {
    "district": re.compile(
        rf"^\s*{_PLACE_LABELS['district']}(?:[ \t]+name)?[ \t]*[:\-–]?[ \t]*$",
        re.IGNORECASE,
    ),
    "state": re.compile(
        rf"^\s*{_PLACE_LABELS['state']}(?:[ \t]+name)?[ \t]*[:\-–]?[ \t]*$",
        re.IGNORECASE,
    ),
}
_PLACE_VALUE_RE = re.compile(rf"[{_PLACE_LETTER}][{_PLACE_LETTER} .'-]{{1,60}}")
_COLUMN_SPLIT_RE = re.compile(r"\s{2,}|\t")
_STATE_HEADER_RE = re.compile(r"\bstate(?:\s+name)?\b", re.IGNORECASE)
_DISTRICT_HEADER_RE = re.compile(r"\bdistrict(?:\s+name)?\b|\bdistt?\.?\b", re.IGNORECASE)
_STATE_CELL_RE = re.compile(r"state(?:\s+name)?", re.IGNORECASE)
_DISTRICT_CELL_RE = re.compile(r"district(?:\s+name)?|distt?\.?", re.IGNORECASE)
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


def _clean_place(raw: str) -> str:
    value = raw.strip(" \t.-–:|,")
    value = re.split(r"\s{2,}|\t|[|,;]|\d", value, maxsplit=1)[0]
    value = _PLACE_STOP_RE.split(value, maxsplit=1)[0].strip(" .-–:")
    if len(value) < 2 or _PLACE_WORD_RE.match(value):
        return ""
    if any(label.fullmatch(value) for label in _PLACE_LABEL_LINE.values()):
        return ""
    if value.isupper():
        value = value.title()
    return value[:120]


def _place_name(text: str, field: str) -> str | None:
    for pattern in _PLACE_PATTERNS[field]:
        for match in pattern.finditer(text):
            value = _clean_place(match.group(1))
            if value:
                return value
    # Labels stacked on their own lines, with the values below them. The labels
    # can be several header cells ("STATE", "DISTRICT", "TEST FARM LOCATION")
    # and the values follow in the same column order.
    lines = [line.strip() for line in text.replace("\u00a0", " ").splitlines()]
    label_re = _PLACE_LABEL_LINE[field]
    header_re = re.compile(r"^[A-Z][A-Z .&/-]{1,60}$")

    def is_header(line: str) -> bool:
        return bool(header_re.fullmatch(line))

    for index, line in enumerate(lines):
        if not line or not label_re.fullmatch(line):
            continue
        start = end = index
        while start > 0 and is_header(lines[start - 1]):
            start -= 1
        while end + 1 < len(lines) and is_header(lines[end + 1]):
            end += 1
        offset = index - start
        values = [item for item in lines[end + 1 :] if item][: end - start + 1]
        if len(values) > offset:
            following = values[offset]
            if _PLACE_VALUE_RE.fullmatch(following.strip(" .-–")):
                value = _clean_place(following)
                if value:
                    return value
    return None


def _split_columns(line: str) -> list[str]:
    return [part.strip() for part in _COLUMN_SPLIT_RE.split(line.strip()) if part.strip()]


def _looks_like_value_row(cells: list[str], header_count: int) -> bool:
    if not cells or not header_count <= len(cells) <= header_count + 1:
        return False
    for cell in cells:
        if len(cell) > 80 or len(cell.split()) > 7 or re.search(r"[.;:]", cell):
            return False
    return True


def _table_places(text: str) -> dict[str, str]:
    """Read a header row such as "STATE   DISTRICT" and the row below it."""
    places: dict[str, str] = {}
    lines = [line.strip() for line in text.replace("\u00a0", " ").splitlines()]
    for index, line in enumerate(lines):
        if not line:
            continue
        state_header = _STATE_HEADER_RE.search(line)
        district_header = _DISTRICT_HEADER_RE.search(line)
        if not state_header and not district_header:
            continue
        heading = line[min(m.start() for m in (state_header, district_header) if m) :]
        header_cells = _split_columns(heading)
        if len(header_cells) < 2:
            continue
        if not (_STATE_CELL_RE.fullmatch(header_cells[0]) or _DISTRICT_CELL_RE.fullmatch(header_cells[0])):
            continue
        keys: list[str | None] = []
        for cell in header_cells:
            if _STATE_CELL_RE.fullmatch(cell):
                keys.append("state")
            elif _DISTRICT_CELL_RE.fullmatch(cell):
                keys.append("district")
            else:
                keys.append(None)
        if not any(keys):
            continue
        following = next((item for item in lines[index + 1 :] if item), "")
        value_cells = _split_columns(following) if following else []
        if _looks_like_value_row(value_cells, len(keys)):
            shift = len(value_cells) - len(keys)
            for position, key in enumerate(keys):
                if not key or key in places:
                    continue
                cell_index = position + shift
                if not 0 <= cell_index < len(value_cells):
                    cell_index = position
                if not 0 <= cell_index < len(value_cells):
                    continue
                value = _clean_place(value_cells[cell_index])
                if value:
                    places[key] = value
            continue
        # Header and values on one line: find the cell with a known state name and
        # take the next cell as the district (for example "STATE DISTRICT Karnataka Mandya").
        inline_cells = _split_columns(heading)
        state_pos = next(
            (pos for pos, cell in enumerate(inline_cells) if _STATE_NAMES_RE.search(cell)), None
        )
        if state_pos is None:
            continue
        if "state" not in places:
            state = _known_state(inline_cells[state_pos])
            if state:
                places["state"] = state
        if "district" not in places and state_pos + 1 < len(inline_cells):
            candidate = _clean_place(inline_cells[state_pos + 1])
            if candidate and len(candidate.split()) <= 5:
                places["district"] = candidate
    return places


def _district_from_prose(text: str) -> str | None:
    for match in _DISTRICT_PROSE_RE.finditer(text):
        value = _clean_place(match.group(1))
        if value:
            return value
    return None


def _known_state(text: str) -> str | None:
    match = _STATE_NAMES_RE.search(text)
    if not match:
        return None
    return match.group(1).title() if match.group(1).isupper() else match.group(1)


def _places_from_text(text: str) -> dict[str, str | None]:
    table = _table_places(text)
    district = (
        table.get("district")
        or _place_name(text, "district")
        or _district_from_prose(text)
    )
    state = table.get("state") or _place_name(text, "state") or _known_state(text)
    return {"district": district, "state": state}


def _soil_type(text: str) -> str | None:
    match = _SOIL_TYPE_RE.search(text)
    if not match:
        return None
    printed = match.group(1).lower()
    matches = [
        name for name in SOIL_TYPES if re.search(rf"\b{re.escape(name.lower())}\b", printed)
    ]
    return matches[0] if len(matches) == 1 else None


def _condition_from_text(segment: str) -> str | None:
    lowered = segment.lower()
    for name, pattern in _SOIL_CONDITION_PATTERNS:
        if pattern.search(lowered):
            return name
    return None


def _soil_condition(text: str) -> str | None:
    for match in _SOIL_CONDITION_RE.finditer(text):
        value = _condition_from_text(match.group(1))
        if value:
            return value
    # Label alone on its line, with the value on the next non-empty line.
    lines = [line.strip() for line in text.replace("\u00a0", " ").splitlines()]
    for index, line in enumerate(lines):
        if not line or not _SOIL_CONDITION_LABEL_RE.fullmatch(line):
            continue
        following = next((item for item in lines[index + 1 :] if item), "")
        value = _condition_from_text(following[:60]) if following else None
        if value:
            return value
    return None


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
    found_places = _places_from_text(text) if has_text else {"district": None, "state": None}
    return {
        "values": values,
        "found": [field for field in FIELD_RANGES if field in values],
        "missing": [field for field in FIELD_RANGES if field not in values],
        "converted": converted,
        "district": found_places["district"],
        "state": found_places["state"],
        "soil_type": _soil_type(text) if has_text else None,
        "soil_condition": _soil_condition(text) if has_text else None,
        "pages": pages,
        "has_text": has_text,
    }
