import { Router } from "express";
import supabase from "./db.js";

const router = Router();

router.get("/", async (req, res) => {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*, profile_sports(sport, skill, positions)")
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

  res.json({ message: "Saved." });
});

export default router;
