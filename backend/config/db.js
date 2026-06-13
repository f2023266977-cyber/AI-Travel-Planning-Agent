import mongoose from "mongoose";

/**
 * Connect to MongoDB if a URI is configured. Returns true on success.
 * When no URI is set (or connection fails) the app continues with an
 * in-memory fallback store so the system runs without Atlas credentials.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("[db] MONGODB_URI not set — using in-memory store (data not persisted).");
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log("[db] Connected to MongoDB Atlas");
    return true;
  } catch (err) {
    console.error("[db] MongoDB connection failed, falling back to in-memory store:", err.message);
    return false;
  }
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}
