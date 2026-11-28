import { Router } from "express";
import supabase, { SPORTS, SKILL_LEVELS } from "./db.js";
import { findFriendship, friendStatus } from "./friends.js";

const router = Router();

router.get("/me", async (req, res) => {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, name")
    .eq("username", req.username)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: "Could not load your profile." });
  }
  if (!profile) {
    return res.status(401).json({ error: "Please log in." });
  }

  res.json(profile);
});

router.get("/", async (req, res) => {
  const { sport, skill } = req.query;
  const suggested = !sport && !skill;

  if (
    (sport && !SPORTS.includes(sport)) ||
    (skill && !SKILL_LEVELS.includes(skill))
  ) {
    return res.status(400).json({ error: "Invalid sport or skill level." });
  }

  let query = supabase
    .from("profile_sports")
    .select("username, sport, skill, profiles(*)")
    .neq("username", req.username);

  let mine = [];

  if (suggested) {
    const { data, error } = await supabase
      .from("profile_sports")
      .select("sport, skill")
      .eq("username", req.username);

    if (error) {
      return res.status(500).json({ error: "Could not load players." });
    }
    if (data.length === 0) {
      return res.json({ suggested, players: [] });
    }

    mine = data;
    query = query.in(
      "sport",
      mine.map((entry) => entry.sport),
    );
  } else {
    if (sport) query = query.eq("sport", sport);
    if (skill) query = query.eq("skill", skill);
  }

  const { data: rows, error } = await query;

  if (error) {
    return res.status(500).json({ error: "Could not load players." });
  }

  const matching = suggested
    ? rows.filter((row) =>
        mine.some(
          (entry) => entry.sport === row.sport && entry.skill === row.skill,
        ),
      )
    : rows;

  const players = new Map();

  for (const row of matching) {
    if (!players.has(row.username)) {
      players.set(row.username, {
        username: row.username,
        name: row.profiles?.name ?? row.username,
        year: row.profiles?.year ?? null,
        matches: [],
      });
    }
    players
      .get(row.username)
      .matches.push({ sport: row.sport, skill: row.skill });
  }

  res.json({
    suggested,
    players: [...players.values()].sort((a, b) => a.name.localeCompare(b.name)),
  });
});

router.get("/:username", async (req, res) => {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*, profile_sports(sport, skill, positions)")
    .eq("username", req.params.username)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: "Could not load this player." });
  }
  if (!profile) {
    return res.status(404).json({ error: "Player not found." });
  }

  const isMe = profile.username === req.username;
  let friendship = null;
  if (!isMe) {
    try {
      friendship = await findFriendship(req.username, profile.username);
    } catch {
      return res.status(500).json({ error: "Could not load this player." });
    }
  }

  res.json({
    username: profile.username,
    name: profile.name,
    isMe,
    year: profile.year ?? null,
    major: profile.major ?? null,
    bio: profile.bio ?? null,
    sports: profile.profile_sports.map((entry) => ({
      sport: entry.sport,
      skill: entry.skill,
      positions: entry.positions ?? "",
    })),
    friendStatus: isMe ? null : friendStatus(friendship, req.username),
  });
});

export default router;
