import axios from "axios";
import { LABELS } from "../constants/labels";
import { useAuthStore } from "../store/useAuthStore";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Single axios instance for the whole app: base URL, auth header and
// session-expiry handling live here instead of in every component/store.
export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && hadToken) {
      useAuthStore.getState().expireSession();
    }
    return Promise.reject(error);
  }
);

// Unwraps the { success, data } envelope.
export const unwrap = (response) => response.data.data;

// Human-friendly error text for non-technical users.
export const getErrorMessage = (error, fallback = LABELS.genericError) => {
  if (!error) return fallback;
  if (error.code === "ECONNABORTED" || !error.response) return LABELS.networkError;

  const { status, data } = error.response;
  if (status === 429) return LABELS.tooManyRequests;
  if (status >= 500) return LABELS.genericError;
  return data?.message || fallback;
};
