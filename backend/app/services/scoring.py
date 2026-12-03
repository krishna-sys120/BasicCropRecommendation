"""Transparent, rule-based compatibility scoring.

Every crop score is the weighted sum of eight visible factor checks. Nothing
here learns from data and nothing is hidden: each factor returns its own
0-100 fit, the weight applied to it, and a structured explanation.

Explanations are returned as `{code, params}` rather than English sentences so
the frontend can localise them. Codes:

    match, outside, edge   -> reasons / limitations for a numeric factor
    raise, lower           -> suggestions for a numeric factor
    soilMatch, soilMismatch, soilSuggestion

A factor earns full credit inside the crop's optimum range, partial credit while
it is within `falloff` of that range, and zero outside it. Soil type is a yes/no
match so a wrong texture cannot be averaged away by good climate figures.
"""

from app.data.crops import CROP_RULES, FACTORS, FACTOR_ORDER, SOIL_TYPE_LOOKUP

MAX_CROPS = 5


def range_fit(value: float, low: float, high: float, falloff: float) -> float:
    """Return 0..1 for how well `value` fits an optimum range."""
    if low <= value <= high:
        return 1.0
    distance = low - value if value < low else value - high
    if distance >= falloff:
        return 0.0
    return max(0.0, 1.0 - distance / falloff)


def _num(value: float) -> str:
    return f"{value:g}"


def _explanation(code: str, key: str, value: float, low: float, high: float) -> dict:
    return {
        "code": code,
        "params": {
            "factor": key,
            "value": value,
            "low": low,
            "high": high,
            "unit": FACTORS[key]["unit"],
        },
    }


def _display_soil(name: str) -> str:
    return SOIL_TYPE_LOOKUP.get(name.strip().lower(), name)


def _soil_factor(soil_type: str, preferred: list[str]) -> dict:
    preferred_list = ", ".join(_display_soil(name) for name in preferred)
    matches = soil_type.strip().lower() in preferred
    fit = 1.0 if matches else 0.0
    return {
        "factor": "soil_type",
        "label": FACTORS["soil_type"]["label"],
        "value": soil_type,
        "unit": "",
        "optimum": preferred_list,
        "weight": round(FACTORS["soil_type"]["weight"] * 100, 1),
        "score": round(fit * 100, 1),
        "status": "match" if matches else "mismatch",
    }


def score_crop(crop_name: str, values: dict) -> dict:
    """Score one crop against a complete set of soil and climate values."""
    rules = CROP_RULES[crop_name]
    factors: list[dict] = []
    reasons: list[dict] = []
    limitations: list[dict] = []
    suggestions: list[dict] = []

    for key in FACTOR_ORDER:
        if key == "soil_type":
            continue

        value = float(values[key])
        low, high = rules["ranges"][key]
        falloff = FACTORS[key]["falloff"]
        fit = range_fit(value, low, high, falloff)
        status = "match" if fit >= 0.85 else ("partial" if fit > 0 else "mismatch")

        factors.append(
            {
                "factor": key,
                "label": FACTORS[key]["label"],
                "value": value,
                "unit": FACTORS[key]["unit"],
                "optimum": f"{_num(low)}–{_num(high)}",
                "weight": round(FACTORS[key]["weight"] * 100, 1),
                "score": round(fit * 100, 1),
                "status": status,
            }
        )

        if fit >= 0.85 and len(reasons) < 3:
            reasons.append(_explanation("match", key, value, low, high))
        if fit < 0.6 and len(limitations) < 3:
            code = "outside" if fit == 0 else "edge"
            limitations.append(_explanation(code, key, value, low, high))
        if fit < 0.85 and len(suggestions) < 3:
            direction = "raise" if value < low else "lower"
            suggestions.append(_explanation(direction, key, value, low, high))

    soil_factor = _soil_factor(values["soil_type"], rules["soil_types"])
    factors.append(soil_factor)

    soil_code = "soilMatch" if soil_factor["status"] == "match" else "soilMismatch"
    soil_params = {
        "soil": soil_factor["value"],
        "preferred": [_display_soil(name) for name in rules["soil_types"]],
    }

    if soil_factor["status"] == "match":
        # Soil is a yes/no check worth naming even when three numeric factors
        # already matched, so it leads the list and the tail is trimmed.
        reasons.insert(0, {"code": soil_code, "params": soil_params})
        del reasons[3:]
    else:
        if len(limitations) < 3:
            limitations.append({"code": soil_code, "params": soil_params})
        if len(suggestions) < 3:
            suggestions.append({"code": "soilSuggestion", "params": soil_params})

    total_weight = sum(item["weight"] for item in factors) / 100
    weighted = sum(
        (item["weight"] / 100) * (item["score"] / 100) for item in factors
    )
    score = round((weighted / total_weight) * 100, 1) if total_weight else 0.0

    return {
        "crop_name": crop_name,
        "score": score,
        "factors": factors,
        "reasons": reasons,
        "limitations": limitations,
        "suggestions": suggestions,
    }


def rank_crops(values: dict, limit: int = MAX_CROPS) -> list[dict]:
    """Score every crop in the knowledge base and return the best `limit`."""
    scored = [score_crop(name, values) for name in CROP_RULES]
    scored.sort(key=lambda item: (-item["score"], item["crop_name"]))
    return scored[:limit]
