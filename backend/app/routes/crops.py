from fastapi import APIRouter

from app.data.crops import CROP_RULES, FACTORS, FACTOR_ORDER, SOIL_TYPE_LOOKUP
from app.schemas.crops import CropRange, CropRead

router = APIRouter(prefix="/crops", tags=["crops"])


@router.get("", response_model=list[CropRead], summary="Crops and their requirement ranges")
def list_crops():
    """The public crop knowledge base, for display and client-side hints."""
    return [
        CropRead(
            name=name,
            soil_types=[
                SOIL_TYPE_LOOKUP[soil]
                for soil in rules["soil_types"]
                if soil in SOIL_TYPE_LOOKUP
            ],
            ranges={
                factor: CropRange(
                    low=rules["ranges"][factor][0],
                    high=rules["ranges"][factor][1],
                    unit=FACTORS[factor]["unit"],
                    label=FACTORS[factor]["label"],
                    weight=round(FACTORS[factor]["weight"] * 100, 1),
                )
                for factor in FACTOR_ORDER
                if factor in rules["ranges"]
            },
        )
        for name, rules in CROP_RULES.items()
    ]
