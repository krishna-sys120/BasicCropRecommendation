import pytest

from app.data.crops import CROP_RULES, FACTORS
from app.services.scoring import rank_crops, range_fit, score_crop


def test_weights_sum_to_one():
    assert sum(factor["weight"] for factor in FACTORS.values()) == pytest.approx(1.0)


def test_range_fit_boundaries():
    assert range_fit(50, 40, 60, 45) == 1.0
    assert range_fit(40, 40, 60, 45) == 1.0
    assert range_fit(60, 40, 60, 45) == 1.0
    # 22.5 past the edge of a 45-wide falloff window -> half credit
    assert range_fit(82.5, 40, 60, 45) == pytest.approx(0.5)
    assert range_fit(200, 40, 60, 45) == 0.0
    # 40 below the range is still inside the 45-wide falloff (1 - 40/45)
    assert range_fit(0, 40, 60, 45) == pytest.approx(1 / 9)
    assert range_fit(-10, 40, 60, 45) == 0.0


def test_scores_are_bounded_and_ranked(rice_payload):
    ranked = rank_crops(rice_payload)

    assert len(ranked) == 5
    scores = [crop["score"] for crop in ranked]
    assert scores == sorted(scores, reverse=True)
    for crop in ranked:
        assert 0 <= crop["score"] <= 100
        assert len(crop["factors"]) == 8
        assert crop["crop_name"] in CROP_RULES


def test_humid_clay_soil_favours_rice(rice_payload):
    ranked = rank_crops(rice_payload)
    assert ranked[0]["crop_name"] == "Rice"
    assert ranked[0]["score"] >= 90
    assert ranked[0]["reasons"]


def test_dry_sandy_soil_favours_bajra(dry_payload):
    ranked = rank_crops(dry_payload)
    assert ranked[0]["crop_name"] == "Bajra"


def test_mismatches_produce_limitations_and_suggestions(dry_payload):
    rice = score_crop("Rice", dry_payload)

    assert any(item["code"] == "outside" for item in rice["limitations"])
    assert any(item["code"] in {"raise", "lower"} for item in rice["suggestions"])
    soil_factor = next(f for f in rice["factors"] if f["factor"] == "soil_type")
    assert soil_factor["status"] == "mismatch"
    assert soil_factor["score"] == 0.0


def test_explanations_are_structured_for_localisation(rice_payload):
    rice = score_crop("Rice", rice_payload)

    assert rice["reasons"], "a well-matched crop should explain why"
    for item in rice["reasons"] + rice["limitations"] + rice["suggestions"]:
        assert isinstance(item, dict)
        assert item["code"]
        assert "params" in item

    numeric = next(item for item in rice["reasons"] if item["code"] == "match")
    assert numeric["params"]["factor"] in FACTORS
    assert {"value", "low", "high", "unit"} <= numeric["params"].keys()

    soil_match = next(item for item in rice["reasons"] if item["code"] == "soilMatch")
    assert soil_match["params"]["soil"] == rice_payload["soil_type"]
    assert soil_match["params"]["preferred"]
    # Display names, not the lowercase keys used for matching.
    assert all(name[0].isupper() for name in soil_match["params"]["preferred"])


def test_no_english_sentences_leak_from_scoring(dry_payload):
    rice = score_crop("Rice", dry_payload)
    for item in rice["reasons"] + rice["limitations"] + rice["suggestions"]:
        assert isinstance(item, dict), f"expected structured explanation, got {item!r}"


def test_scoring_is_deterministic(rice_payload):
    first = rank_crops(rice_payload)
    second = rank_crops(rice_payload)
    assert [c["crop_name"] for c in first] == [c["crop_name"] for c in second]
    assert [c["score"] for c in first] == [c["score"] for c in second]
