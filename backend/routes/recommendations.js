import { Router } from "express";
import { predict, getOptions } from "../services/mlClient.js";
import { localPredict, localOptions } from "../services/localRecommender.js";
import { Store } from "../models/store.js";

const router = Router();

const REQUIRED = ["budget", "trip_type", "days", "month", "category"];

function validate(body) {
  const errors = [];
  for (const key of REQUIRED) {
    if (body[key] === undefined || body[key] === null || body[key] === "") {
      errors.push(`${key} is required`);
    }
  }
  if (body.budget !== undefined && Number(body.budget) <= 0) errors.push("budget must be > 0");
  if (body.days !== undefined && (Number(body.days) < 1 || Number(body.days) > 60))
    errors.push("days must be between 1 and 60");
  if (body.month !== undefined && (Number(body.month) < 1 || Number(body.month) > 12))
    errors.push("month must be between 1 and 12");
  return errors;
}

// GET /api/options — categories / interests / trip types for the UI.
// Falls back to the built-in Node recommender if the Python ML service is down.
router.get("/options", async (_req, res) => {
  try {
    res.json(await getOptions());
  } catch (err) {
    res.json(localOptions());
  }
});

// POST /api/recommend — validate, call ML, persist history, return ranked results
router.post("/recommend", async (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ error: "Validation failed", errors });

  const payload = {
    budget: Number(req.body.budget),
    trip_type: String(req.body.trip_type),
    travelers: Number(req.body.travelers) || 1,
    days: Number(req.body.days),
    month: Number(req.body.month),
    category: String(req.body.category),
    interests: Array.isArray(req.body.interests) ? req.body.interests : [],
    region: String(req.body.region || "anywhere"),
    search: String(req.body.search || ""),
    top_n: Number(req.body.top_n) || 6,
  };

  let result;
  try {
    result = await predict(payload); // Python Random Forest service
  } catch (err) {
    console.warn("[recommend] ML service unavailable, using Node fallback:", err.message);
    result = localPredict(payload); // built-in Node recommender
  }

  const userId = req.body.userId || "demo-user";
  Store.addHistory({
    userId,
    request: payload,
    topRecommendation: result.recommendations[0] || null,
    recommendations: result.recommendations,
  }).catch((e) => console.error("[history] save failed:", e.message));

  res.json(result);
});

export default router;
