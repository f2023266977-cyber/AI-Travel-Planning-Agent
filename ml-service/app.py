"""
FastAPI ML service for the AI Travel Planning Agent.

Exposes:
  GET  /health           -> service + model status
  GET  /options          -> valid categories / interests / trip types (for the UI)
  POST /predict          -> ranked destination recommendations for a user profile

If a trained model is not found, the service falls back to a transparent
rule-based scorer so the system still works end-to-end before training.
"""

import os
from typing import List, Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from features import (
    CATEGORIES,
    INTERESTS,
    TRIP_TYPES,
    build_feature_vector,
    parse_list,
)

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(HERE, "data", "destinations.csv")
MODEL_PATH = os.path.join(HERE, "model", "travel_model.joblib")
META_PATH = os.path.join(HERE, "model", "metadata.joblib")

app = FastAPI(title="AI Travel Planning ML Service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DESTINATIONS = pd.read_csv(DATA_PATH)

MODEL = None
META = None
if os.path.exists(MODEL_PATH):
    import joblib

    MODEL = joblib.load(MODEL_PATH)
    META = joblib.load(META_PATH)
    print(f"Loaded trained model ({len(META['classes'])} destination classes)")
else:
    print("No trained model found — using rule-based fallback. Run train_model.py.")


class PredictRequest(BaseModel):
    budget: float = Field(..., gt=0, description="Total trip budget")
    trip_type: str = Field(..., description="solo | couple | family | friends")
    travelers: int = Field(1, ge=1, le=20)
    days: int = Field(..., ge=1, le=60)
    month: int = Field(..., ge=1, le=12)
    category: str = Field(..., description="One of the travel categories")
    interests: List[str] = Field(default_factory=list)
    region: str = Field("anywhere", description="'anywhere' or 'pakistan' (local area filter)")
    top_n: int = Field(6, ge=1, le=20)


def _rule_based_score(user: dict, dest) -> float:
    """Transparent 0..1 score used when no trained model is present."""
    days = int(user["days"])
    est_cost = float(dest["avg_cost_per_day"]) * days
    score = 0.0
    if user["budget"] >= est_cost:
        score += 0.30
    else:
        score += 0.30 * max(0.0, user["budget"] / est_cost)
    if int(user["month"]) in [int(m) for m in parse_list(dest["best_months"])]:
        score += 0.15
    if str(user["category"]).lower() in parse_list(dest["categories"]):
        score += 0.15
    if str(user["trip_type"]).lower() in parse_list(dest["trip_types"]):
        score += 0.10
    dest_interests = set(parse_list(dest["interests"]))
    user_interests = set(i.lower() for i in user["interests"])
    if user_interests:
        score += 0.20 * (len(dest_interests & user_interests) / len(user_interests))
    score += 0.10 * (float(dest["popularity"]) / 100.0)
    return float(min(score, 1.0))


def _suitability_scores(user: dict):
    """Return {dest_id: score in 0..1} using the model if available, else rules."""
    if MODEL is not None:
        # One feature row per destination; use predicted proba for that dest class.
        rows, ids = [], []
        for _, dest in DESTINATIONS.iterrows():
            rows.append(build_feature_vector(user, dest))
            ids.append(int(dest["id"]))
        proba = MODEL.predict_proba(np.array(rows, dtype=float))
        classes = list(MODEL.classes_)
        scores = {}
        for i, dest_id in enumerate(ids):
            col = classes.index(dest_id) if dest_id in classes else None
            # probability assigned to this destination's own feature row
            scores[dest_id] = float(proba[i][col]) if col is not None else 0.0
        # normalize to 0..1 for a stable, readable suitability score
        mx = max(scores.values()) or 1.0
        return {k: v / mx for k, v in scores.items()}
    return {
        int(d["id"]): _rule_based_score(user, d)
        for _, d in DESTINATIONS.iterrows()
    }


def _reason(user: dict, dest, est_cost: float) -> str:
    bits = []
    if user["budget"] >= est_cost:
        bits.append("fits your budget")
    else:
        bits.append("slightly above budget")
    if int(user["month"]) in [int(m) for m in parse_list(dest["best_months"])]:
        bits.append(f"great to visit in month {user['month']}")
    if str(user["category"]).lower() in parse_list(dest["categories"]):
        bits.append(f"strong for {user['category']} trips")
    shared = set(parse_list(dest["interests"])) & set(i.lower() for i in user["interests"])
    if shared:
        bits.append("matches interests: " + ", ".join(sorted(shared)))
    if str(user["trip_type"]).lower() in parse_list(dest["trip_types"]):
        bits.append(f"ideal for {user['trip_type']} travel")
    return f"{dest['name']} is recommended because it " + "; ".join(bits) + "."


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": MODEL is not None,
        "destinations": int(len(DESTINATIONS)),
    }


@app.get("/options")
def options():
    return {
        "categories": CATEGORIES,
        "interests": INTERESTS,
        "trip_types": TRIP_TYPES,
        "regions": ["anywhere", "pakistan"],
        "currency": "PKR",
        "months": list(range(1, 13)),
    }


@app.post("/predict")
def predict(req: PredictRequest):
    user = req.dict()
    scores = _suitability_scores(user)

    # "local area" filter: when Pakistan is selected, only show Pakistani places.
    pool = DESTINATIONS
    if str(user.get("region", "anywhere")).lower() == "pakistan":
        pool = DESTINATIONS[DESTINATIONS["country"].str.lower() == "pakistan"]

    results = []
    for _, dest in pool.iterrows():
        dest_id = int(dest["id"])
        days = int(user["days"])
        est_cost = round(float(dest["avg_cost_per_day"]) * days * user["travelers"], 2)
        per_person = round(float(dest["avg_cost_per_day"]) * days, 2)
        results.append({
            "id": dest_id,
            "name": dest["name"],
            "country": dest["country"],
            "continent": dest["continent"],
            "suitability": round(scores.get(dest_id, 0.0) * 100, 1),
            "estimated_cost": est_cost,
            "estimated_cost_per_person": per_person,
            "avg_cost_per_day": float(dest["avg_cost_per_day"]),
            "recommended_days": int(dest["recommended_days"]),
            "best_months": [int(m) for m in parse_list(dest["best_months"])],
            "attractions": parse_list(dest["interests"]),
            "categories": parse_list(dest["categories"]),
            "popularity": int(dest["popularity"]),
            "safety": int(dest["safety"]),
            "within_budget": bool(user["budget"] >= est_cost),
            "reason": _reason(user, dest, est_cost),
        })

    results.sort(key=lambda r: r["suitability"], reverse=True)
    return {
        "model": "random_forest" if MODEL is not None else "rule_based",
        "count": req.top_n,
        "recommendations": results[: req.top_n],
        "budget_breakdown": _budget_breakdown(results[: req.top_n], user),
    }


def _budget_breakdown(recs, user):
    """Simple per-day budget split for the top recommendation."""
    if not recs:
        return None
    top = recs[0]
    daily = top["avg_cost_per_day"]
    return {
        "destination": top["name"],
        "days": int(user["days"]),
        "travelers": int(user["travelers"]),
        "per_day_total": round(daily * user["travelers"], 2),
        "split": {
            "accommodation": round(daily * 0.40, 2),
            "food": round(daily * 0.25, 2),
            "activities": round(daily * 0.20, 2),
            "transport": round(daily * 0.15, 2),
        },
        "total_estimate": top["estimated_cost"],
        "your_budget": user["budget"],
        "remaining": round(user["budget"] - top["estimated_cost"], 2),
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
