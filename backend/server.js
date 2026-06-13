import "dotenv/config";
import express from "express";
import cors from "cors";

import { connectDB } from "./config/db.js";
import { mlHealth } from "./services/mlClient.js";
import recommendationsRouter from "./routes/recommendations.js";
import historyRouter from "./routes/history.js";
import favoritesRouter from "./routes/favorites.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api", recommendationsRouter);
app.use("/api/history", historyRouter);
app.use("/api/favorites", favoritesRouter);

app.get("/api/health", async (_req, res) => {
  let ml = { status: "down" };
  try {
    ml = await mlHealth();
  } catch (_) {
    /* ml service down */
  }
  res.json({ status: "ok", ml });
});

app.use((err, _req, res, _next) => {
  console.error("[error]", err);
  res.status(500).json({ error: "Internal server error", detail: err.message });
});

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[server] Backend running on http://localhost:${PORT}`);
    console.log(`[server] ML service: ${process.env.ML_SERVICE_URL || "http://localhost:8000"}`);
  });
}

start();
