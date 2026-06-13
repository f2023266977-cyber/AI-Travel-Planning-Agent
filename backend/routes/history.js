import { Router } from "express";
import { Store } from "../models/store.js";

const router = Router();

// GET /api/history?userId=demo-user
router.get("/", async (req, res) => {
  const userId = req.query.userId || "demo-user";
  res.json(await Store.listHistory(userId));
});

// DELETE /api/history?userId=demo-user
router.delete("/", async (req, res) => {
  const userId = req.query.userId || "demo-user";
  await Store.clearHistory(userId);
  res.json({ ok: true });
});

export default router;
