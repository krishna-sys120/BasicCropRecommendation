"""Parse agricultural report text into structured soil parameters.

The OCR itself runs in the browser with Tesseract.js (free, on-device). This
module turns the recognised text into values a farmer can verify: it never
fills a missing parameter with zero, flags implausible or conflicting numbers,
and reports the unit it actually saw.
"""

import re

from app.schemas.ocr import OcrParseResponse, OcrValue, SoilTypeGuess

PPM_TO_KG_HA = 2.24  # 1 ppm in the top 15 cm ≈ 2.24 kg/ha (bulk density 1.5)

FIELD_LABELS = {
    "nitrogen": [
        r"available\s+nitrogen",
        r"nitrogen",
        r"nitrate\s+nitrogen",
        r"total\s+n(?:itrogen)?",
        r"available\s+n",
        r"n\s*\(\s*kg",
        r"^\s*n\s*[:=-]",
    ],
    "phosphorus": [
        r"available\s+phosphorus",
        r"available\s+p(?:2o5)?\b",
        r"phosphorus",
        r"phosphate",
        r"p\s*2\s*o\s*5",
        r"p2o5",
        r"^\s*p\s*[:=-]",
    ],
    "potassium": [
        r"available\s+potassium",
        r"available\s+k(?:2o)?\b",
        r"potassium",
        r"potash",
        r"k\s*2\s*o",
        r"k2o",
        r"^\s*k\s*[:=-]",
    ],
    "ph": [
        r"soil\s+ph",
        r"ph\s+value",
        r"soil\s+reaction",
        r"reaction",
        r"\bph\b",
    ],
    "ec": [
        r"electrical\s+conductivity",
        r"\bec\b",
        r"conductivity",
    ],
    "organic_carbon": [
        r"organic\s+carbon",
        r"walkley",
        r"\boc\b",
        r"carbon",
    ],
}

PLAUSIBLE = {
    "nitrogen": (0, 600),
    "phosphorus": (0, 400),
    "potassium": (0, 800),
    "ph": (3.0, 10.0),
    "ec": (0, 25),
    "organic_carbon": (0, 15),
}

NUMBER_TOKEN = re.compile(r"[0-9OoIlSsBb]{1,6}(?:[.,][0-9OoIlSsBb]{1,2})?")
UNIT_PATTERN = re.compile(
    r"(kg\s*/\s*ha|kg\s*/\s*hectare|kg\s*ha|mg\s*/\s*kg|ppm|d\s*s\s*/\s*m|"
    r"ds\s*/\s*m|meq|cmol|percent|%)",
    re.IGNORECASE,
)

OCR_DIGITS = str.maketrans({"O": "0", "o": "0", "I": "1", "l": "1", "S": "5", "s": "5", "B": "8", "b": "6"})

SOIL_KEYWORDS = [
    ("red loam", "Red loam"),
    ("red soil", "Red loam"),
    ("black cotton", "Black cotton"),
    ("black soil", "Black cotton"),
    ("silt loam", "Silt loam"),
    ("sandy loam", "Sandy"),
    ("sandy", "Sandy"),
    ("alluvial", "Alluvial"),
    ("laterite", "Laterite"),
    ("clay", "Clay"),
    ("loam", "Silt loam"),
]


def _normalise(text: str) -> str:
    text = text.replace("\u00a0", " ").replace("−", "-")
    digits = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
    text = text.translate(digits)
    text = re.sub(r"[ \t]+", " ", text)
    return text


def _clean_token(token: str) -> tuple[float | None, bool]:
    """Return (number, repaired) for a numeric token, repairing obvious slips."""
    repaired = False
    cleaned = token
    if any(char.isalpha() for char in token):
        cleaned = token.translate(OCR_DIGITS)
        repaired = True
    cleaned = cleaned.replace(",", ".")
    try:
        return float(cleaned), repaired
    except ValueError:
        return None, repaired


def _find_unit(text: str) -> str | None:
    match = UNIT_PATTERN.search(text)
    if not match:
        return None
    unit = match.group(1).lower().replace(" ", "")
    if unit in {"kg/ha", "kg/hectare", "kgha"}:
        return "kg/ha"
    if unit in {"mg/kg", "ppm"}:
        return "ppm"
    if unit in {"ds/m", "meq", "cmol"}:
        return "dS/m"
    if unit in {"percent", "%"}:
        return "%"
    return unit


def _label_pattern(labels: list[str]) -> re.Pattern:
    return re.compile("|".join(f"(?:{label})" for label in labels), re.IGNORECASE)


_LABEL_PATTERNS = {field: _label_pattern(labels) for field, labels in FIELD_LABELS.items()}


def _extract_from_line(field: str, line: str) -> tuple[float, str | None, bool] | None:
    pattern = _LABEL_PATTERNS[field]
    match = pattern.search(line)
    if not match:
        return None

    remainder = line[match.end() :]
    # Chemical formulae such as (P2O5) and (K2O) contain digits that are not
    # measurements; strip them before looking for a value. OCR often reads the
    # letter O as a zero ("P205"), so both spellings are removed.
    remainder = re.sub(
        r"\(?\s*[pk]\s*2\s*[o0]\s*[5s]?\s*\)?",
        " ",
        remainder,
        flags=re.IGNORECASE,
    )
    # Prefer a number after the separator ("Soil pH : 6.8"); some cards print
    # the value before the label instead ("285 N").
    separator = re.search(r"[:=]", remainder)
    preferred = remainder[separator.end() :] if separator else remainder
    source = remainder
    candidates: list[re.Match] = []
    for candidate_source in (preferred, remainder, line):
        found = list(NUMBER_TOKEN.finditer(candidate_source))
        if found:
            source, candidates = candidate_source, found
            break
    if not candidates:
        return None

    for candidate in candidates:
        token = candidate.group(0)
        if not any(char.isdigit() or char in "OoIlSsBb" for char in token):
            continue
        # Skip dates such as 12/05/2024 and phone-like runs.
        before = source[candidate.start() - 1] if candidate.start() else ""
        after = source[candidate.end() : candidate.end() + 1]
        if "/" in (before, after):
            continue
        # A value written straight after the formula letter is still part of
        # the formula the scrub above missed, not a measurement.
        if before.lower() in {"p", "k"} and after.lower() in {"0", "o", ")", ""}:
            continue
        value, repaired = _clean_token(token)
        if value is None:
            continue
        if 1900 <= value <= 2100 and not field == "ec":
            continue
        tail = source[candidate.end() : candidate.end() + 20]
        return value, _find_unit(tail) or _find_unit(remainder), repaired
    return None


def _plausible(field: str, value: float) -> bool:
    low, high = PLAUSIBLE[field]
    return low <= value <= high


def _soil_guess(text: str) -> SoilTypeGuess:
    lowered = text.lower()
    for keyword, canonical in SOIL_KEYWORDS:
        if keyword in lowered:
            confidence = "high" if " " in keyword else "medium"
            return SoilTypeGuess(value=canonical, keyword=keyword, confidence=confidence)
    return SoilTypeGuess()


def parse_report_text(text: str, pages: int | None = None) -> OcrParseResponse:
    normalised = _normalise(text)
    lines = [line.strip() for line in normalised.splitlines() if line.strip()]
    fields: dict[str, OcrValue] = {}
    warnings: list[str] = []

    for field in FIELD_LABELS:
        hits: list[tuple[float, str | None, bool, str]] = []
        for line in lines:
            found = _extract_from_line(field, line)
            if found is None:
                continue
            value, unit, repaired, *rest = (*found, line)
            hit_line = rest[0] if rest else line
            hits.append((value, unit, repaired, hit_line))

        if not hits:
            fields[field] = OcrValue(detected=False, confidence="none")
            continue

        values = [hit[0] for hit in hits]
        chosen = values[0]
        unit = hits[0][1]
        repaired = any(hit[2] for hit in hits)
        line = hits[0][3]

        suspicious = False
        notes: list[str] = []

        if repaired:
            suspicious = True
            notes.append("digitRepaired")

        if len({round(value, 2) for value in values}) > 1:
            suspicious = True
            notes.append("conflict")

        converted = False
        original_unit = unit
        if field in {"nitrogen", "phosphorus", "potassium"} and unit == "ppm":
            chosen = round(chosen * PPM_TO_KG_HA, 1)
            unit = "kg/ha"
            converted = True
            notes.append("convertedPpm")
            if not _plausible(field, chosen):
                suspicious = True
                notes.append("outsideRange")

        if unit is None and field in {"nitrogen", "phosphorus", "potassium"}:
            suspicious = True
            notes.append("noUnit")
        if field == "ph" and unit is not None:
            notes.append("unitIgnored")

        if not _plausible(field, chosen):
            suspicious = True
            notes.append("outsideRange")

        if field == "ph" and _plausible(field, chosen) and not 4.0 <= chosen <= 9.0:
            suspicious = True

        if unit is None and field in {"ph", "ec", "organic_carbon"}:
            confidence = "medium"
        elif unit is not None:
            confidence = "high"
        else:
            confidence = "low"

        fields[field] = OcrValue(
            value=round(chosen, 2),
            raw_value=str(values[0]),
            unit=unit,
            detected=True,
            confidence=confidence,
            suspicious=suspicious,
            converted=converted,
            original_unit=original_unit,
            note=",".join(notes) or None,
            line=line[:160],
        )

    soil_type = _soil_guess(text)
    detected = [field for field, value in fields.items() if value.detected]

    if not detected:
        warnings.append("noValues")
    if len(normalised.strip()) < 40:
        warnings.append("shortText")
    if any(fields[field].suspicious for field in detected):
        warnings.append("suspiciousValues")
    if any(fields[field].confidence == "low" for field in detected):
        warnings.append("lowConfidence")
    if soil_type.value is None:
        warnings.append("noSoilType")

    return OcrParseResponse(
        fields=fields,
        soil_type=soil_type,
        warnings=warnings,
        text_length=len(normalised),
        pages=pages,
    )
