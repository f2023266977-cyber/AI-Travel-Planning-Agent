import mongoose from "mongoose";
import { isDBConnected } from "../config/db.js";

const historySchema = new mongoose.Schema(
  {
    userId: { type: String, default: "demo-user", index: true },
    request: { type: Object, required: true },
    topRecommendation: { type: Object },
    recommendations: { type: Array, default: [] },
  },
  { timestamps: true }
);

const favoriteSchema = new mongoose.Schema(
  {
    userId: { type: String, default: "demo-user", index: true },
    destinationId: { type: Number, required: true },
    name: String,
    country: String,
    suitability: Number,
    estimatedCost: Number,
    snapshot: { type: Object },
  },
  { timestamps: true }
);
favoriteSchema.index({ userId: 1, destinationId: 1 }, { unique: true });

export const History = mongoose.model("History", historySchema);
export const Favorite = mongoose.model("Favorite", favoriteSchema);

/**
 * In-memory fallback used when MongoDB is unavailable. Implements just enough
 * of the surface the routes need.
 */
const mem = { history: [], favorites: [], seq: 1 };

export const Store = {
  async addHistory(doc) {
    if (isDBConnected()) return (await History.create(doc)).toObject();
    const item = { _id: String(mem.seq++), createdAt: new Date().toISOString(), ...doc };
    mem.history.unshift(item);
    return item;
  },
  async listHistory(userId) {
    if (isDBConnected()) return History.find({ userId }).sort({ createdAt: -1 }).limit(50).lean();
    return mem.history.filter((h) => h.userId === userId);
  },
  async clearHistory(userId) {
    if (isDBConnected()) return History.deleteMany({ userId });
    mem.history = mem.history.filter((h) => h.userId !== userId);
    return { acknowledged: true };
  },
  async addFavorite(doc) {
    if (isDBConnected()) {
      return Favorite.findOneAndUpdate(
        { userId: doc.userId, destinationId: doc.destinationId },
        doc,
        { upsert: true, new: true }
      ).lean();
    }
    const existing = mem.favorites.find(
      (f) => f.userId === doc.userId && f.destinationId === doc.destinationId
    );
    if (existing) return existing;
    const item = { _id: String(mem.seq++), createdAt: new Date().toISOString(), ...doc };
    mem.favorites.unshift(item);
    return item;
  },
  async listFavorites(userId) {
    if (isDBConnected()) return Favorite.find({ userId }).sort({ createdAt: -1 }).lean();
    return mem.favorites.filter((f) => f.userId === userId);
  },
  async removeFavorite(userId, destinationId) {
    if (isDBConnected()) return Favorite.deleteOne({ userId, destinationId });
    mem.favorites = mem.favorites.filter(
      (f) => !(f.userId === userId && f.destinationId === destinationId)
    );
    return { acknowledged: true };
  },
};
