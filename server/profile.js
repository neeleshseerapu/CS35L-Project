import { Router } from "express";
import supabase from "./db.js";
import { isValidSlot, uniqueSlots } from "./availability.js";

const router = Router();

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
  const { name, year, major, sports } = req.body;

  const { error } = await supabase
    .from("profiles")
    .update({ name, year, major })
    .eq("username", req.username);

  if (error) {
    return res.status(500).json({ error: "Could not save your profile." });
  }

  if (sports) {
    await supabase.from("profile_sports").delete().eq("username", req.username);

    const rows = sports.map((s) => ({
      username: req.username,
      sport: s.sport,
      skill: s.skill,
      positions: s.positions,
    }));

    if (rows.length > 0) {
      const { error: sportsError } = await supabase
        .from("profile_sports")
        .insert(rows);
      if (sportsError) {
        return res.status(500).json({ error: "Could not save your sports." });
      }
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
      return res.status(500).json({ error: "Could not save your schedule." });
  }

  res.json({ availability: rows.map(({ day, slot }) => ({ day, slot })) });
});
export default router;
