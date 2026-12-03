"""Practical cultivation guidance derived from the crop rule base.

Everything here is plain, reviewable data: indicative sowing windows, seed
rates, spacing, irrigation intervals and the growth stages where water stress
hurts yield most. Values are typical package-of-practices figures for Indian
conditions and are labelled as indicative in the UI — they are not
farm-specific prescriptions.

Nutrient and water status are not stored here: they are computed from the
farmer's own values against the crop's preferred range in `data/crops.py`, so a
"low nitrogen" label always traces back to a visible rule.
"""

CROP_GUIDANCE = {
    "Rice": {
        "sow_months": [6, 7],
        "harvest_months": [10, 11],
        "seed_rate": {"value": 20, "unit": "kg/acre"},
        "spacing": {"row_cm": 20, "plant_cm": 15},
        "irrigation_interval_days": 4,
        "critical_stages": ["tillering", "panicleInitiation", "flowering", "grainFilling"],
    },
    "Wheat": {
        "sow_months": [10, 11],
        "harvest_months": [3, 4],
        "seed_rate": {"value": 40, "unit": "kg/acre"},
        "spacing": {"row_cm": 22, "plant_cm": 8},
        "irrigation_interval_days": 12,
        "critical_stages": ["crownRootInitiation", "tillering", "flowering", "grainFilling"],
    },
    "Maize": {
        "sow_months": [6, 7],
        "harvest_months": [9, 10],
        "seed_rate": {"value": 8, "unit": "kg/acre"},
        "spacing": {"row_cm": 60, "plant_cm": 20},
        "irrigation_interval_days": 8,
        "critical_stages": ["kneeHigh", "tasselling", "silking", "grainFilling"],
    },
    "Ragi": {
        "sow_months": [6, 7],
        "harvest_months": [10, 11],
        "seed_rate": {"value": 4, "unit": "kg/acre"},
        "spacing": {"row_cm": 22, "plant_cm": 10},
        "irrigation_interval_days": 7,
        "critical_stages": ["tillering", "flowering", "grainFilling"],
    },
    "Jowar": {
        "sow_months": [6, 7],
        "harvest_months": [10, 11],
        "seed_rate": {"value": 4, "unit": "kg/acre"},
        "spacing": {"row_cm": 45, "plant_cm": 15},
        "irrigation_interval_days": 10,
        "critical_stages": ["bootLeaf", "flowering", "grainFilling"],
    },
    "Bajra": {
        "sow_months": [6, 7],
        "harvest_months": [9, 10],
        "seed_rate": {"value": 2, "unit": "kg/acre"},
        "spacing": {"row_cm": 45, "plant_cm": 15},
        "irrigation_interval_days": 9,
        "critical_stages": ["tillering", "flowering", "grainFilling"],
    },
    "Cotton": {
        "sow_months": [5, 6],
        "harvest_months": [10, 11, 12],
        "seed_rate": {"value": 1.5, "unit": "kg/acre"},
        "spacing": {"row_cm": 90, "plant_cm": 60},
        "irrigation_interval_days": 10,
        "critical_stages": ["squareFormation", "flowering", "bollDevelopment"],
    },
    "Sugarcane": {
        "sow_months": [1, 2],
        "harvest_months": [12, 1],
        "seed_rate": {"value": 12000, "unit": "setts/acre"},
        "spacing": {"row_cm": 90, "plant_cm": 30},
        "irrigation_interval_days": 7,
        "critical_stages": ["tillering", "grandGrowth", "maturity"],
    },
    "Groundnut": {
        "sow_months": [6, 7],
        "harvest_months": [10, 11],
        "seed_rate": {"value": 40, "unit": "kg/acre"},
        "spacing": {"row_cm": 30, "plant_cm": 10},
        "irrigation_interval_days": 8,
        "critical_stages": ["flowering", "pegging", "podFilling"],
    },
    "Soybean": {
        "sow_months": [6, 7],
        "harvest_months": [10, 11],
        "seed_rate": {"value": 25, "unit": "kg/acre"},
        "spacing": {"row_cm": 45, "plant_cm": 10},
        "irrigation_interval_days": 10,
        "critical_stages": ["flowering", "podFormation", "seedFilling"],
    },
    "Chickpea": {
        "sow_months": [10, 11],
        "harvest_months": [2, 3],
        "seed_rate": {"value": 30, "unit": "kg/acre"},
        "spacing": {"row_cm": 30, "plant_cm": 10},
        "irrigation_interval_days": 15,
        "critical_stages": ["branching", "flowering", "podFormation"],
    },
    "Pigeon pea": {
        "sow_months": [6, 7],
        "harvest_months": [12, 1],
        "seed_rate": {"value": 8, "unit": "kg/acre"},
        "spacing": {"row_cm": 90, "plant_cm": 20},
        "irrigation_interval_days": 14,
        "critical_stages": ["flowering", "podFormation", "podFilling"],
    },
    "Mustard": {
        "sow_months": [10, 11],
        "harvest_months": [2, 3],
        "seed_rate": {"value": 2, "unit": "kg/acre"},
        "spacing": {"row_cm": 30, "plant_cm": 10},
        "irrigation_interval_days": 20,
        "critical_stages": ["rosette", "flowering", "siliquaFormation"],
    },
    "Potato": {
        "sow_months": [10, 11],
        "harvest_months": [1, 2],
        "seed_rate": {"value": 800, "unit": "kg/acre"},
        "spacing": {"row_cm": 60, "plant_cm": 20},
        "irrigation_interval_days": 7,
        "critical_stages": ["tuberInitiation", "tuberBulking"],
    },
    "Tomato": {
        "sow_months": [6, 7],
        "harvest_months": [9, 10, 11],
        "seed_rate": {"value": 8000, "unit": "seedlings/acre"},
        "spacing": {"row_cm": 60, "plant_cm": 45},
        "irrigation_interval_days": 5,
        "critical_stages": ["flowering", "fruitSet", "fruitDevelopment"],
    },
}

# pH bands used to explain a soil reaction in plain language. The crop's own
# preferred range still decides the score; these bands only drive guidance.
def status_for(value: float, low: float, high: float) -> str:
    """Return 'low', 'ok' or 'high' for a measured value against a range."""
    if value < low:
        return "low"
    if value > high:
        return "high"
    return "ok"


def nutrient_status(crop_name: str, values: dict, rules: dict) -> dict:
    """Status of N, P, K and water against the crop's own preferred ranges."""
    ranges = rules["ranges"]

    def band(key: str) -> str:
        low, high = ranges[key]
        return status_for(float(values[key]), low, high)

    ph_low, ph_high = ranges["ph"]
    ph = float(values["ph"])
    if ph < ph_low:
        ph_status = "acidic"
    elif ph > ph_high:
        ph_status = "alkaline"
    else:
        ph_status = "ok"

    rain_low, rain_high = ranges["rainfall"]
    rain = float(values["rainfall"])
    if rain < rain_low:
        water_status = "supplement"
    elif rain > rain_high:
        water_status = "drainage"
    else:
        water_status = "ok"

    return {
        "nitrogen_status": band("nitrogen"),
        "phosphorus_status": band("phosphorus"),
        "potassium_status": band("potassium"),
        "ph_status": ph_status,
        "water_status": water_status,
    }


def guidance_for(crop_name: str, values: dict, rules: dict) -> dict:
    """Cultivation guidance plus the crop-relative nutrient/water status."""
    crop = CROP_GUIDANCE[crop_name]
    return {
        **crop,
        **nutrient_status(crop_name, values, rules),
    }
