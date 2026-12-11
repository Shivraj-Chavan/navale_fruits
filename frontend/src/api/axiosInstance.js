import axios from "axios";

const isCapacitorNative =
  typeof window !== "undefined" &&
  Boolean(window.Capacitor && window.Capacitor.isNativePlatform?.());

const isLocalBrowser =
  typeof window !== "undefined" &&
  !isCapacitorNative &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1") &&
  Boolean(window.location.port);

// Use same-origin relative URL ("") on localhost:<port> so Vite proxies /api & /uploads
// to http://localhost:5001 without cross-origin CORS issues (and Express on :5001 serves directly).
// In production & Capacitor Android app, use VITE_API_BASE_URL (https://navalefresh.com).
export const API_BASE_URL = (
  isLocalBrowser ? "" : import.meta.env.VITE_API_BASE_URL || "/"
).replace(/\/+$/, "");

const axiosInstance = axios.create({
  baseURL: API_BASE_URL || "/",
  timeout: 15000,
});

// Request Interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const isAdminAuthenticated =
      localStorage.getItem("navale_admin_auth") === "true";

    if (isAdminAuthenticated) {
      config.headers["X-Admin-Auth"] = "true";
    }

    // Automatically let browser set multipart boundary when sending FormData
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else if (!config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Something went wrong communicating with the server";

    // Attach normalized message onto the error object for clean UI toasts
    error.normalizedMessage = serverMessage;

    if (error.response?.status === 401) {
      localStorage.removeItem("navale_admin_auth");
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
