const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "https://ezyzip.onrender.com/api"
).replace(/\/$/, "");

export const apiRequest = async (path, options = {}) => {
  const headers = new Headers(options.headers || {});
  const token = sessionStorage.getItem("token");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
      window.location.replace("/login");
    }
  }

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
};
