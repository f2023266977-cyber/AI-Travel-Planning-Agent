import axios from "axios";

// In dev, Vite proxies /api -> http://localhost:5000 (see vite.config.js).
const api = axios.create({ baseURL: "/api" });

export const USER_ID = "demo-user";

export const getOptions = () => api.get("/options").then((r) => r.data);

export const recommend = (form) =>
  api.post("/recommend", { ...form, userId: USER_ID }).then((r) => r.data);

export const getHistory = () =>
  api.get("/history", { params: { userId: USER_ID } }).then((r) => r.data);

export const clearHistory = () =>
  api.delete("/history", { params: { userId: USER_ID } }).then((r) => r.data);

export const getFavorites = () =>
  api.get("/favorites", { params: { userId: USER_ID } }).then((r) => r.data);

export const addFavorite = (destination) =>
  api.post("/favorites", { userId: USER_ID, destination }).then((r) => r.data);

export const removeFavorite = (destinationId) =>
  api
    .delete(`/favorites/${destinationId}`, { params: { userId: USER_ID } })
    .then((r) => r.data);
