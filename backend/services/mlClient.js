import axios from "axios";

const ML_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

const client = axios.create({ baseURL: ML_URL, timeout: 15000 });

export async function getOptions() {
  const { data } = await client.get("/options");
  return data;
}

export async function predict(payload) {
  const { data } = await client.post("/predict", payload);
  return data;
}

export async function mlHealth() {
  const { data } = await client.get("/health");
  return data;
}
