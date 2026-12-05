const TOKEN_KEY = "token";

export const API = "http://localhost:3001";
export const SPORTS = [
   "Badminton",
   "Basketball",
   "Climbing",
   "Cornhole",
   "Football",
   "Futsal",
   "Kickball",
   "Racquetball",
   "Running",
   "Sand Volleyball",
   "Soccer",
   "Softball",
   "Spikeball",
   "Squash",
   "Swimming",
   "Table Tennis",
   "Tennis",
   "Ultimate Frisbee",
   "Volleyball",
   "Dodgeball",
   "Martial Arts",
   "Pickleball",
   "Rugby",
   "Lacrosse",
];
export const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"];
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
// Two-hour time slots, listed by their starting hour.
export const SLOTS = ["08", "10", "12", "14", "16", "18", "20"];
// The [latitude, longitude] for each pin on the map.
// [GenAI Use] Prompt: "I've got the list of UCLA locations for our map. Can you fill
//     in the [lat, lng] coordinates for each one?"
// [GenAI Use] LLM Response Start
export const LOCATIONS = {
   "John Wooden Center": [34.07165, -118.44541],
   "Student Activities Center": [34.07152, -118.44409],
   "Pauley Pavilion": [34.07049, -118.44679],
   "Intramural Field": [34.07228, -118.4469],
   "Drake Stadium": [34.0721, -118.44853],
   "Spaulding Field": [34.06938, -118.44686],
   "Wallis Annenberg Stadium": [34.07267, -118.44548],
   "Los Angeles Tennis Center": [34.07013, -118.44844],
   "Sunset Canyon Recreation Center": [34.07477, -118.45231],
   "Hitch Basketball Courts": [34.07397, -118.45348],
};
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: Checked each pin on the map to make sure it landed on the
//     right building.
export const LOCATION_SPORTS = {
   "John Wooden Center": [
      "Basketball",
      "Volleyball",
      "Badminton",
      "Racquetball",
      "Squash",
      "Table Tennis",
      "Climbing",
      "Dodgeball",
      "Martial Arts",
   ],
   "Student Activities Center": [
      "Basketball",
      "Volleyball",
      "Futsal",
      "Badminton",
      "Swimming",
   ],
   "Pauley Pavilion": ["Basketball", "Volleyball"],
   "Intramural Field": [
      "Soccer",
      "Football",
      "Softball",
      "Ultimate Frisbee",
      "Spikeball",
      "Kickball",
      "Cornhole",
   ],
   "Drake Stadium": ["Running", "Soccer", "Football", "Ultimate Frisbee"],
   "Spaulding Field": ["Football"],
   "Wallis Annenberg Stadium": ["Soccer", "Rugby", "Lacrosse"],
   "Los Angeles Tennis Center": ["Tennis"],
   "Sunset Canyon Recreation Center": [
      "Tennis",
      "Sand Volleyball",
      "Swimming",
      "Pickleball",
   ],
   "Hitch Basketball Courts": ["Basketball"],
};

export const locationPath = (name) => `/map/${encodeURIComponent(name)}`;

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

// Wraps fetch: adds the login token, parses the JSON, and throws an error if the request fails.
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

   const data = await res.json().catch(() => null);

   // The token is invalid or expired, so log the user out.
   if (res.status === 401) {
      clearToken();
      window.location.assign("/login");
   }

   // The account isn't verified yet, so send the user to the verify page.
   if (res.status === 403 && data?.needsVerification) {
      window.location.assign("/verify");
   }

   if (!res.ok) {
      throw new Error(data?.error || "Something went wrong.");
   }

   if (data === null) {
      throw new Error(
         "Could not read the server's reply. Is the API server the one running on port 3001?",
      );
   }

   return data;
}

// "14" -> "2pm–4pm"
// [GenAI Use] Prompt: can you help me create a slot label to like store
// each blocks of check so 18 means a 2 hour block of 6 - 8 pm
// [GenAI Use] LLM Response Start
export function slotLabel(slot) {
   const start = Number(slot);
   const fmt = (h) => `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;
   return `${fmt(start)}–${fmt(start + 2)}`;
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: the slot number just like converts like from 8
// the smallest digit to the am and pm. which is well-aligned with what I
// planned for like opening the times for games from 8 am to like 8 pm
// time block that ends at 10 pm this maps 24-hour time to 12-hour time
// without a special case for noon
