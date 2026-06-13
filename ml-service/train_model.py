"""
Trains a Random Forest model for the AI Travel Planning Agent.

The destinations dataset describes each destination's profile (cost, best months,
categories, interests, suitable trip types). We synthesize labeled training
samples by drawing realistic user-preference vectors that "match" each
destination, then train a RandomForestClassifier to predict the destination id
from a user-preference feature vector.

At inference time the model's predicted class probabilities give us both a
ranking of destinations and a per-destination suitability score.

Run:  python train_model.py
Output: model/travel_model.joblib  (+ model/metadata.joblib)
"""

import os
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
import joblib

from features import (
    CATEGORIES,
    INTERESTS,
    TRIP_TYPES,
    build_feature_vector,
    parse_list,
    FEATURE_NAMES,
)

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(HERE, "data", "destinations.csv")
MODEL_DIR = os.path.join(HERE, "model")
SAMPLES_PER_DESTINATION = 220
RNG = np.random.default_rng(42)


def synthesize_user_for_destination(dest):
    """Create a plausible user-preference profile that fits a destination,
    with noise so the model learns a tolerant decision boundary."""
    dest_cats = parse_list(dest["categories"])
    dest_interests = parse_list(dest["interests"])
    dest_trip_types = parse_list(dest["trip_types"])
    best_months = [int(m) for m in parse_list(dest["best_months"])]

    # Budget: total trip budget centered around the destination's true cost,
    # with wide noise so under/over budget cases appear in training.
    days = int(dest["recommended_days"])
    days = max(2, int(RNG.normal(days, 2)))
    true_cost = dest["avg_cost_per_day"] * days
    budget = float(max(150, RNG.normal(true_cost * 1.15, true_cost * 0.45)))

    travelers = int(np.clip(RNG.integers(1, 6), 1, 8))

    # Month: usually one of the best months, occasionally off-season.
    if RNG.random() < 0.8 and best_months:
        month = int(RNG.choice(best_months))
    else:
        month = int(RNG.integers(1, 13))

    # Category: usually one the destination supports.
    if RNG.random() < 0.85 and dest_cats:
        category = str(RNG.choice(dest_cats))
    else:
        category = str(RNG.choice(CATEGORIES))

    # Trip type: usually a supported one.
    if RNG.random() < 0.85 and dest_trip_types:
        trip_type = str(RNG.choice(dest_trip_types))
    else:
        trip_type = str(RNG.choice(TRIP_TYPES))

    # Interests: a subset of the destination's, plus occasional random ones.
    k = int(RNG.integers(1, max(2, len(dest_interests))))
    chosen = list(RNG.choice(dest_interests, size=min(k, len(dest_interests)), replace=False))
    if RNG.random() < 0.3:
        chosen.append(str(RNG.choice(INTERESTS)))
    interests = list(dict.fromkeys(chosen))

    return {
        "budget": budget,
        "trip_type": trip_type,
        "travelers": travelers,
        "days": days,
        "month": month,
        "category": category,
        "interests": interests,
    }


def main():
    df = pd.read_csv(DATA_PATH)
    print(f"Loaded {len(df)} destinations from {DATA_PATH}")

    X, y = [], []
    for _, dest in df.iterrows():
        for _ in range(SAMPLES_PER_DESTINATION):
            user = synthesize_user_for_destination(dest)
            X.append(build_feature_vector(user, dest))
            y.append(int(dest["id"]))

    X = np.array(X, dtype=float)
    y = np.array(y, dtype=int)
    print(f"Synthesized {len(X)} training samples with {X.shape[1]} features")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_leaf=2,
        n_jobs=-1,
        random_state=42,
        class_weight="balanced",
    )
    model.fit(X_train, y_train)

    acc = accuracy_score(y_test, model.predict(X_test))
    print(f"Hold-out accuracy: {acc:.3f}")

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(model, os.path.join(MODEL_DIR, "travel_model.joblib"))
    joblib.dump(
        {
            "feature_names": FEATURE_NAMES,
            "categories": CATEGORIES,
            "interests": INTERESTS,
            "trip_types": TRIP_TYPES,
            "classes": model.classes_.tolist(),
        },
        os.path.join(MODEL_DIR, "metadata.joblib"),
    )
    print(f"Saved model to {MODEL_DIR}/travel_model.joblib")


if __name__ == "__main__":
    main()
