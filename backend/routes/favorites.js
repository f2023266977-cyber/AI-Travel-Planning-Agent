import { Router } from "express";
import { Store } from "../models/store.js";

const router = Router();

// GET /api/favorites?userId=demo-user
router.get("/", async (req, res) => {
  const userId = req.query.userId || "demo-user";
  res.json(await Store.listFavorites(userId));
});

// POST /api/favorites  { userId, destination }
router.post("/", async (req, res) => {
  const userId = req.body.userId || "demo-user";
  const d = req.body.destination;
  if (!d || d.id === undefined)
    return res.status(400).json({ error: "destination with id is required" });

  const saved = await Store.addFavorite({
    userId,
    destinationId: Number(d.id),
    name: d.name,
    country: d.country,
    suitability: d.suitability,
    estimatedCost: d.estimated_cost,
    snapshot: d,
  });
  res.status(201).json(saved);
});

// DELETE /api/favorites/:destinationId?userId=demo-user
router.delete("/:destinationId", async (req, res) => {
  const userId = req.query.userId || "demo-user";
  await Store.removeFavorite(userId, Number(req.params.destinationId));
  res.json({ ok: true });
});

export default router;
