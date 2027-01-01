const TOKEN_KEY = "brandknew-admin-token";

export function getDirectBackendUrl() {
  return (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");
}

export function buildApiUrl(path, { direct = false } = {}) {
  if (direct) {
    const base = getDirectBackendUrl();
    if (base) return `${base}${path}`;
  }
  return path;
}

export function saveAdminToken(token) {
  if (typeof window === "undefined" || !token) return;
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

export function clearAdminToken() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getAdminAuthHeaders() {
  if (typeof window === "undefined") return {};
  try {
    const token = sessionStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}
