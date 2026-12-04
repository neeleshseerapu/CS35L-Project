import { Router } from "express";
import supabase, { LOCATIONS, SPORTS, SKILL_LEVELS } from "./db.js";
import { isValidSlot, uniqueSlots } from "./availability.js";

const router = Router();

const MAX_BIO_LENGTH = 500;
const MAX_NAME_LENGTH = 50;
const MAX_DETAIL_LENGTH = 100;

// [GenAI Use] Prompt: Use this players.js as a reference to build the
// profile API endpoints the same way
// [GenAI Use] LLM Response Start
function findDetailsProblem({ name, year, major }) {
   if (name != null && (typeof name !== "string" || !name.trim())) {
      return "Please enter your name.";
   }
   if (name && name.trim().length > MAX_NAME_LENGTH) {
      return `Your name can be at most ${MAX_NAME_LENGTH} characters.`;
   }

   for (const [label, value] of [
      ["Year", year],
      ["Major", major],
   ]) {
      if (value != null && typeof value !== "string") {
         return `Invalid ${label.toLowerCase()}.`;
      }
      if (value && value.trim().length > MAX_DETAIL_LENGTH) {
         return `${label} can be at most ${MAX_DETAIL_LENGTH} characters.`;
      }
   }
   return null;
}

function findSportsProblem(sports) {
   if (!Array.isArray(sports)) return "Invalid sports.";

   const listed = new Set();
   for (const entry of sports) {
      if (!SPORTS.includes(entry?.sport)) {
         return "Please choose every sport from the list.";
      }
      if (!SKILL_LEVELS.includes(entry.skill)) {
         return "Please select a skill level for every sport.";
      }
      if (entry.positions != null && typeof entry.positions !== "string") {
         return "Invalid positions.";
      }
      if (
         entry.positions &&
         entry.positions.trim().length > MAX_DETAIL_LENGTH
      ) {
         return `Positions can be at most ${MAX_DETAIL_LENGTH} characters.`;
      }
      if (listed.has(entry.sport)) {
         return "Each sport can only be listed once.";
      }
      listed.add(entry.sport);
   }
   return null;
}

async function replaceSports(username, sports) {
   const rows = sports.map((entry) => ({
      username,
      sport: entry.sport,
      skill: entry.skill,
      positions: entry.positions?.trim() ?? "",
   }));

   if (rows.length > 0) {
      const { error } = await supabase
         .from("profile_sports")
         .upsert(rows, { onConflict: "username,sport" });
      if (error) return error;
   }

   let removal = supabase
      .from("profile_sports")
      .delete()
      .eq("username", username);
   if (rows.length > 0) {
      const kept = rows.map((row) => `"${row.sport}"`).join(",");
      removal = removal.not("sport", "in", `(${kept})`);
   }

   const { error } = await removal;
   return error;
}

router.get("/", async (req, res) => {
   const { data: profile, error } = await supabase
      .from("profiles")
      .select(
         "*, profile_sports(sport, skill, positions), availability(day, slot)",
      )
      .eq("username", req.username)
      .maybeSingle();

   if (error) {
      return res.status(500).json({ error: "Could not load your profile." });
   }
   if (!profile) {
      return res.status(404).json({ error: "Profile not found." });
   }

   res.json(profile);
});

router.put("/", async (req, res) => {
   const { name, year, major, bio, sports } = req.body ?? {};

   const detailsProblem = findDetailsProblem({ name, year, major });
   if (detailsProblem) {
      return res.status(400).json({ error: detailsProblem });
   }

   if (bio != null && typeof bio !== "string") {
      return res.status(400).json({ error: "Invalid bio." });
   }
   if (bio && bio.trim().length > MAX_BIO_LENGTH) {
      return res.status(400).json({
         error: `Your bio can be at most ${MAX_BIO_LENGTH} characters.`,
      });
   }

   if (sports != null) {
      const sportsProblem = findSportsProblem(sports);
      if (sportsProblem) {
         return res.status(400).json({ error: sportsProblem });
      }
   }

   const { error } = await supabase
      .from("profiles")
      .update({
         name: name?.trim(),
         year: year?.trim(),
         major: major?.trim(),
         bio: bio?.trim(),
      })
      .eq("username", req.username);

   if (error) {
      return res.status(500).json({ error: "Could not save your profile." });
   }

   if (sports != null) {
      const sportsError = await replaceSports(req.username, sports);
      if (sportsError) {
         return res.status(500).json({ error: "Could not save your sports." });
      }
   }

   // A profile is complete once it has at least one sport
   const { count } = await supabase
      .from("profile_sports")
      .select("*", { count: "exact", head: true })
      .eq("username", req.username);

   const is_complete = count > 0;

   await supabase
      .from("profiles")
      .update({ is_complete: is_complete })
      .eq("username", req.username);

   res.json({ message: "Saved.", is_complete });
});

// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: It helped me think of what data schema I wanted
// to store all the informations that I wanted from a user's profile
// After like deciding, I added extra stuffs like day and hour time be
// included in our user profile for the purposes of filtering with time
// availability. Having a set of starting point is making it faster for
// me to realize what I want and need for the app.

// PUT /api/profile/availability  body: { availability: [{ day:"mon", slot:"18" }, ...] }
router.put("/availability", async (req, res) => {
   const { availability } = req.body ?? {};

   if (!Array.isArray(availability) || !availability.every(isValidSlot)) {
      return res.status(400).json({ error: "Invalid availability." });
   }

   const { error: deleteError } = await supabase
      .from("availability")
      .delete()
      .eq("username", req.username);
   if (deleteError)
      return res.status(500).json({ error: "Could not save your schedule." });

   const rows = uniqueSlots(availability).map((e) => ({
      username: req.username,
      day: e.day,
      slot: e.slot,
   }));
   if (rows.length > 0) {
      const { error: insertError } = await supabase
         .from("availability")
         .insert(rows);
      if (insertError)
         return res
            .status(500)
            .json({ error: "Could not save your schedule." });
   }

   res.json({ availability: rows.map(({ day, slot }) => ({ day, slot })) });
});
// Retrieve the current user's favorite locations
router.get("/favorites", async (req, res) => {
   const { data, error } = await supabase
      .from("profiles")
      .select("favorite_locations")
      .eq("username", req.username)
      .maybeSingle();

   if (error) {
      return res.status(500).json({
         error: "Could not load favorite locations.",
      });
   }

   if (!data) {
      return res.status(404).json({
         error: "Profile not found.",
      });
   }

   res.json({
      favorite_locations: data.favorite_locations,
   });
});

// Update the current user's favorite locations
router.put("/favorites", async (req, res) => {
   const { favorite_locations } = req.body ?? {};

   if (
      !Array.isArray(favorite_locations) ||
      !favorite_locations.every((location) => LOCATIONS.includes(location))
   ) {
      return res.status(400).json({
         error: "Invalid favorite locations.",
      });
   }

   const uniqueLocations = [...new Set(favorite_locations)];

   const { data, error } = await supabase
      .from("profiles")
      .update({ favorite_locations: uniqueLocations })
      .eq("username", req.username)
      .select("favorite_locations")
      .maybeSingle();

   if (error) {
      return res.status(500).json({
         error: "Could not save favorite locations.",
      });
   }

   if (!data) {
      return res.status(404).json({
         error: "Profile not found.",
      });
   }

   res.json({
      favorite_locations: data.favorite_locations,
   });
});
export default router;
