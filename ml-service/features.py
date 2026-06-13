"""
Shared feature-encoding logic used by both training and inference so the
exact same vector layout is produced in both places.
"""

# Canonical vocabularies. Keep these stable — changing order/size invalidates a
# previously trained model.
CATEGORIES = ["beach", "city", "nature", "culture", "adventure", "luxury", "romantic", "party", "history"]
INTERESTS = [
    "beach", "relaxation", "culture", "adventure", "food", "shopping", "history",
    "nightlife", "nature", "hiking", "diving", "skiing", "art", "technology",
    "wildlife", "photography", "romance",
]
TRIP_TYPES = ["solo", "couple", "family", "friends"]

MONTHS = list(range(1, 13))


def parse_list(value):
    """Parse a ';' or ',' separated cell into a clean list of lowercase tokens."""
    if value is None:
        return []
    s = str(value).strip()
    if not s:
        return []
    sep = ";" if ";" in s else ","
    return [t.strip().lower() for t in s.split(sep) if t.strip()]


def _multi_hot(values, vocab):
    vset = set(v.lower() for v in values)
    return [1.0 if term in vset else 0.0 for term in vocab]


def build_feature_vector(user, dest):
    """Build the feature vector describing how well a (user, destination) pair fits.

    user: dict with budget, trip_type, travelers, days, month, category, interests
    dest: pandas Series / dict row from destinations.csv
    """
    days = max(1, int(user.get("days") or dest["recommended_days"]))
    est_cost = float(dest["avg_cost_per_day"]) * days * 1.0
    budget = float(user.get("budget") or est_cost)

    # Budget fit: ratio of budget to estimated cost (clipped) + boolean affordability.
    budget_ratio = budget / est_cost if est_cost > 0 else 1.0
    budget_ratio = max(0.0, min(budget_ratio, 3.0))
    affordable = 1.0 if budget >= est_cost else 0.0

    # Month fit: is the user's travel month among the destination's best months?
    best_months = [int(m) for m in parse_list(dest["best_months"])]
    month = int(user.get("month") or 1)
    month_fit = 1.0 if month in best_months else 0.0

    # Category match.
    dest_cats = parse_list(dest["categories"])
    user_cat = str(user.get("category") or "").lower()
    category_match = 1.0 if user_cat in dest_cats else 0.0

    # Trip-type match.
    dest_trip_types = parse_list(dest["trip_types"])
    user_trip = str(user.get("trip_type") or "").lower()
    trip_match = 1.0 if user_trip in dest_trip_types else 0.0

    # Interest overlap (count + ratio).
    dest_interests = set(parse_list(dest["interests"]))
    user_interests = set(i.lower() for i in (user.get("interests") or []))
    overlap = len(dest_interests & user_interests)
    overlap_ratio = overlap / len(user_interests) if user_interests else 0.0

    # Normalized scalars.
    travelers = float(user.get("travelers") or 1)
    popularity = float(dest["popularity"]) / 100.0
    safety = float(dest["safety"]) / 100.0
    days_norm = days / 14.0

    features = [
        budget_ratio,
        affordable,
        month_fit,
        category_match,
        trip_match,
        float(overlap),
        overlap_ratio,
        travelers / 8.0,
        days_norm,
        popularity,
        safety,
    ]
    features += _multi_hot([user_cat], CATEGORIES)
    features += _multi_hot([user_trip], TRIP_TYPES)
    features += _multi_hot(user_interests, INTERESTS)
    features += _multi_hot([str(month)], [str(m) for m in MONTHS])

    return features


FEATURE_NAMES = (
    [
        "budget_ratio",
        "affordable",
        "month_fit",
        "category_match",
        "trip_match",
        "interest_overlap",
        "interest_overlap_ratio",
        "travelers_norm",
        "days_norm",
        "popularity",
        "safety",
    ]
    + [f"cat_{c}" for c in CATEGORIES]
    + [f"trip_{t}" for t in TRIP_TYPES]
    + [f"interest_{i}" for i in INTERESTS]
    + [f"month_{m}" for m in MONTHS]
)
