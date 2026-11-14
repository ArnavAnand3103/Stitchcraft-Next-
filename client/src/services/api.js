import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true, // sends the HTTP-only auth cookie
  headers: { "Content-Type": "application/json" },
});

// If a protected request returns 401 mid-session, tell AuthContext the session ended.
// If a protected request returns 403, the user's role changed or token is stale — also redirect.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const status = error.response?.status;
    const message = error.response?.data?.message || "";
    if (!url.includes("/auth/")) {
      if (status === 401) {
        window.dispatchEvent(new Event("auth:expired"));
      }
      // "Forbidden" on a customer/measurement route means stale cookie with wrong role
      if (status === 403 && message === "Forbidden") {
        window.dispatchEvent(new Event("auth:expired"));
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err) =>
  err?.response?.data?.message || "Something went wrong. Please try again.";

export default api;
