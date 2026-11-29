const TOKEN_KEY = 'token';

export const API = 'http://localhost:3001';
export const SPORTS = ['Basketball', 'Soccer', 'Tennis', 'Volleyball', 'Football'];
export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const DAY_LABELS = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};
export const SLOTS = ["08", "10", "12", "14", "16", "18", "20"];

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
    try {
        localStorage.setItem(TOKEN_KEY, token);
    } catch {
        return;
    }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    return;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = {};
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Could not reach the server. Is it running?");
  }

  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    clearToken();
    window.location.assign("/login");
  }

  if (res.status === 403 && data.needsVerification) {
    window.location.assign('/verify');
  }

  if (!res.ok) {
    throw new Error(data.error || "Something went wrong.");
  }

  return data;
}

export function slotLabel(slot) {
  const start = Number(slot);
  const fmt = (h) => `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;
  return `${fmt(start)}–${fmt(start + 2)}`;
}
