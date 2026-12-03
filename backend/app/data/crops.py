"""Crop requirement knowledge base and scoring weights.

The data here is intentionally plain Python so it can be reviewed and edited
without touching scoring logic. Ranges are starting values compiled from public
extension guidance and must be reviewed for each agro-climatic zone.

Nutrients are in kg/ha available N, P2O5 and K2O; pH is a soil reaction value;
temperature is °C; humidity is %; rainfall is mm per season.
"""

SOIL_TYPES = [
    "Red loam",
    "Black cotton",
    "Alluvial",
    "Sandy",
    "Clay",
    "Laterite",
    "Silt loam",
]

SOIL_TYPE_LOOKUP = {name.lower(): name for name in SOIL_TYPES}

# Weight of each factor in the final compatibility score. Weights sum to 1.0.
# `falloff` is how far past a crop's optimum a value may sit before it earns
# zero for that factor (linear decay in between).
FACTORS = {
    "rainfall": {"label": "Rainfall", "unit": "mm", "weight": 0.18, "falloff": 700},
    "temperature": {"label": "Temperature", "unit": "°C", "weight": 0.16, "falloff": 9},
    "ph": {"label": "Soil pH", "unit": "pH", "weight": 0.15, "falloff": 1.6},
    "nitrogen": {"label": "Nitrogen (N)", "unit": "kg/ha", "weight": 0.13, "falloff": 60},
    "phosphorus": {"label": "Phosphorus (P)", "unit": "kg/ha", "weight": 0.11, "falloff": 45},
    "potassium": {"label": "Potassium (K)", "unit": "kg/ha", "weight": 0.10, "falloff": 45},
    "humidity": {"label": "Humidity", "unit": "%", "weight": 0.09, "falloff": 22},
    "soil_type": {"label": "Soil type", "unit": "", "weight": 0.08, "falloff": 0},
}

FACTOR_ORDER = [
    "rainfall",
    "temperature",
    "ph",
    "nitrogen",
    "phosphorus",
    "potassium",
    "humidity",
    "soil_type",
]

CROP_RULES = {
    "Rice": {
        "soil_types": ["clay", "alluvial", "silt loam"],
        "ranges": {
            "nitrogen": (80, 120),
            "phosphorus": (40, 60),
            "potassium": (40, 60),
            "ph": (5.5, 7.0),
            "temperature": (22, 32),
            "humidity": (70, 90),
            "rainfall": (1000, 2500),
        },
    },
    "Wheat": {
        "soil_types": ["alluvial", "silt loam", "black cotton"],
        "ranges": {
            "nitrogen": (60, 100),
            "phosphorus": (30, 50),
            "potassium": (30, 50),
            "ph": (6.0, 7.5),
            "temperature": (10, 25),
            "humidity": (45, 65),
            "rainfall": (400, 900),
        },
    },
    "Maize": {
        "soil_types": ["silt loam", "alluvial", "red loam"],
        "ranges": {
            "nitrogen": (60, 100),
            "phosphorus": (30, 50),
            "potassium": (30, 50),
            "ph": (5.8, 7.0),
            "temperature": (20, 30),
            "humidity": (55, 75),
            "rainfall": (500, 900),
        },
    },
    "Ragi": {
        "soil_types": ["red loam", "laterite", "sandy"],
        "ranges": {
            "nitrogen": (40, 60),
            "phosphorus": (20, 40),
            "potassium": (20, 40),
            "ph": (5.5, 7.5),
            "temperature": (20, 30),
            "humidity": (50, 70),
            "rainfall": (450, 900),
        },
    },
    "Jowar": {
        "soil_types": ["black cotton", "red loam"],
        "ranges": {
            "nitrogen": (40, 80),
            "phosphorus": (20, 40),
            "potassium": (20, 40),
            "ph": (6.0, 8.0),
            "temperature": (25, 32),
            "humidity": (40, 60),
            "rainfall": (400, 700),
        },
    },
    "Bajra": {
        "soil_types": ["sandy", "red loam"],
        "ranges": {
            "nitrogen": (30, 60),
            "phosphorus": (15, 30),
            "potassium": (15, 30),
            "ph": (6.5, 8.5),
            "temperature": (25, 35),
            "humidity": (35, 55),
            "rainfall": (300, 600),
        },
    },
    "Cotton": {
        "soil_types": ["black cotton", "red loam"],
        "ranges": {
            "nitrogen": (60, 100),
            "phosphorus": (30, 50),
            "potassium": (30, 60),
            "ph": (6.5, 8.0),
            "temperature": (25, 35),
            "humidity": (50, 70),
            "rainfall": (500, 1000),
        },
    },
    "Sugarcane": {
        "soil_types": ["alluvial", "black cotton", "silt loam"],
        "ranges": {
            "nitrogen": (100, 150),
            "phosphorus": (50, 80),
            "potassium": (50, 80),
            "ph": (6.0, 7.5),
            "temperature": (25, 35),
            "humidity": (65, 85),
            "rainfall": (1000, 2000),
        },
    },
    "Groundnut": {
        "soil_types": ["sandy", "red loam"],
        "ranges": {
            "nitrogen": (20, 40),
            "phosphorus": (20, 40),
            "potassium": (20, 40),
            "ph": (6.0, 7.5),
            "temperature": (25, 32),
            "humidity": (55, 75),
            "rainfall": (450, 900),
        },
    },
    "Soybean": {
        "soil_types": ["black cotton", "red loam"],
        "ranges": {
            "nitrogen": (30, 60),
            "phosphorus": (25, 45),
            "potassium": (25, 45),
            "ph": (6.0, 7.0),
            "temperature": (20, 30),
            "humidity": (60, 80),
            "rainfall": (600, 1000),
        },
    },
    "Chickpea": {
        "soil_types": ["black cotton", "red loam"],
        "ranges": {
            "nitrogen": (20, 40),
            "phosphorus": (20, 40),
            "potassium": (20, 40),
            "ph": (6.0, 8.0),
            "temperature": (15, 25),
            "humidity": (40, 60),
            "rainfall": (300, 600),
        },
    },
    "Pigeon pea": {
        "soil_types": ["red loam", "black cotton"],
        "ranges": {
            "nitrogen": (20, 40),
            "phosphorus": (20, 40),
            "potassium": (20, 40),
            "ph": (6.0, 7.5),
            "temperature": (25, 35),
            "humidity": (50, 70),
            "rainfall": (500, 900),
        },
    },
    "Mustard": {
        "soil_types": ["alluvial", "silt loam"],
        "ranges": {
            "nitrogen": (40, 60),
            "phosphorus": (20, 40),
            "potassium": (20, 40),
            "ph": (6.0, 7.5),
            "temperature": (10, 22),
            "humidity": (45, 65),
            "rainfall": (300, 600),
        },
    },
    "Potato": {
        "soil_types": ["silt loam", "alluvial", "sandy"],
        "ranges": {
            "nitrogen": (60, 100),
            "phosphorus": (40, 60),
            "potassium": (60, 90),
            "ph": (5.5, 6.8),
            "temperature": (15, 22),
            "humidity": (60, 80),
            "rainfall": (400, 800),
        },
    },
    "Tomato": {
        "soil_types": ["red loam", "silt loam", "alluvial"],
        "ranges": {
            "nitrogen": (50, 80),
            "phosphorus": (30, 50),
            "potassium": (40, 60),
            "ph": (6.0, 7.0),
            "temperature": (20, 28),
            "humidity": (60, 80),
            "rainfall": (400, 800),
        },
    },
}


def canonical_soil_type(value: str) -> str:
    """Return the display form of a soil type, raising on unknown values."""
    key = value.strip().lower()
    if key not in SOIL_TYPE_LOOKUP:
        raise ValueError(
            f"Unknown soil type '{value}'. Choose one of: {', '.join(SOIL_TYPES)}"
        )
    return SOIL_TYPE_LOOKUP[key]
