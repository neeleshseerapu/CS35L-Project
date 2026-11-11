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
  const { name, year, major, bio } = req.body;

  const { data: profile, error } = await supabase
    .from("profiles")
    .update({ name, year, major, bio })
    .eq("username", req.username)
    .select()
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: "Could not save your profile." });
  }

  res.json(profile);
});

export default router;
