// [Anant GenAI Use] Prompt: "in this file, go through the functions i've created and double check
//   their implementations through a test suite you create, making sure to properly test each edge
//   case (boundaries, extreme values, invalid values, etc.). imagine yourself as a full stress
//   tester and ensure that these functions uphold their use case. once you finish this, report back
//   to me with which functions fail which tests, and why you believe they fail. furthermore, i want
//   you to suggest any potential refactors to these functions that help increase implementation ease
//   and brevity, but make sure to not touch functionality. each function should operate the same
//   logically as it did before, with the only changes being semantic in order to increase
//   readability. if a change is simply cosmetic or for the sake of a change, don't make it. you
//   should only make refactors that impact the code in a meaningful way according to strong
//   refactoring principles. give a report on the refactors you made and why, so i can properly
//   review it and ensure they all make sense."
// [Anant GenAI Use] LLM Response Start
import { Router } from "express";
import supabase, { SPORTS, SKILL_LEVELS } from "./db.js";
import { findFriendship, friendStatus } from "./friends.js";
import { overlaps, slotKey } from "./availability.js";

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

// With no filters, this suggests players who share your sports and skill levels.
// With overlap=true, it only keeps players who are free at the same times as you.
router.get("/", async (req, res) => {
  const { sport, skill } = req.query;
  const overlap = req.query.overlap === "true";
  const suggested = !sport && !skill && !overlap;

  if (
    (sport && !SPORTS.includes(sport)) ||
    (skill && !SKILL_LEVELS.includes(skill))
  ) {
    return res.status(400).json({ error: "Invalid sport or skill level." });
  }

  let query = supabase
    .from("profile_sports")
    .select("username, sport, skill, positions, profiles(*)")
    .neq("username", req.username);

  let mine = [];
  let mySchedule = [];

  if (overlap) {
    const { data, error } = await supabase
      .from("availability")
      .select("day, slot")
      .eq("username", req.username);
    if (error) {
      return res.status(500).json({ error: "Could not load players." });
    }
    if (data.length === 0) {
      return res.json({ suggested, overlap, needsSchedule: true, players: [] });
    }
    mySchedule = data;
  }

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

  // Suggested players need to match your skill level too, not just the sport.
  const matching = suggested
    ? rows.filter((row) =>
        mine.some(
          (entry) => entry.sport === row.sport && entry.skill === row.skill,
        ),
      )
    : rows;

  // Groups the results into one entry per player with all their matching sports.
  const players = new Map();

  for (const row of matching) {
    if (!players.has(row.username)) {
      players.set(row.username, {
        username: row.username,
        name: row.profiles?.name ?? row.username,
        year: row.profiles?.year ?? null,
        major: row.profiles?.major ?? null,
        bio: row.profiles?.bio ?? null,
        matches: [],
      });
    }
    players.get(row.username).matches.push({
      sport: row.sport,
      skill: row.skill,
      positions: row.positions ?? "",
    });
  }

  let list = [...players.values()];

  // Keeps players who share a free time slot with you and lists which slots they are.
  if (overlap && list.length > 0) {
    const { data: slots, error: slotsError } = await supabase
      .from("availability")
      .select("username, day, slot")
      .in(
        "username",
        list.map((p) => p.username),
      );
    if (slotsError) {
      return res.status(500).json({ error: "Could not load players." });
    }

    const schedules = new Map();
    for (const row of slots) {
      if (!schedules.has(row.username)) schedules.set(row.username, []);
      schedules.get(row.username).push(row);
    }

    const myKeys = new Set(mySchedule.map(slotKey));
    list = list
      .filter((p) => overlaps(mySchedule, schedules.get(p.username) ?? []))
      .map((p) => ({
        ...p,
        sharedSlots: schedules
          .get(p.username)
          .filter((e) => myKeys.has(slotKey(e)))
          .map(({ day, slot }) => ({ day, slot })),
      }));
  }

  res.json({
    suggested,
    overlap,
    players: list.sort((a, b) => a.name.localeCompare(b.name)),
  });
});

// players the caller passed on in the swipe deck
router.get("/me/passes", async (req, res) => {
  const { data, error } = await supabase
    .from("player_passes")
    .select("passed")
    .eq("username", req.username);

  if (error) {
    return res
      .status(500)
      .json({ error: "Could not load the players you passed." });
  }

  res.json(data.map((row) => row.passed));
});

router.post("/:username/pass", async (req, res) => {
  const passed = req.params.username;

  if (passed === req.username) {
    return res.status(400).json({ error: "You cannot pass on yourself." });
  }

  const { error } = await supabase
    .from("player_passes")
    .upsert(
      { username: req.username, passed },
      { onConflict: "username,passed", ignoreDuplicates: true },
    );

  if (error?.code === "23503") {
    return res.status(404).json({ error: "Player not found." });
  }
  if (error) {
    return res.status(500).json({ error: "Could not save your pass." });
  }

  res.status(201).json({ passed });
});

router.get("/:username", async (req, res) => {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "*, profile_sports(sport, skill, positions), availability(day, slot), users(email_verified)",
    )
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
    verified: profile.users?.email_verified === true,
    year: profile.year ?? null,
    major: profile.major ?? null,
    bio: profile.bio ?? null,
    sports: profile.profile_sports.map((entry) => ({
      sport: entry.sport,
      skill: entry.skill,
      positions: entry.positions ?? "",
    })),
    availability: (profile.availability ?? []).map(({ day, slot }) => ({
      day,
      slot,
    })),
    friendStatus: isMe ? null : friendStatus(friendship, req.username),
  });
});

export default router;
// [Anant GenAI Use] LLM Response End
// [Anant GenAI Use] Reflection: for each file, it provided a good suite that properly stress
//   tested each function for my functionalities and ensured that they behaved the way they were
//   supposed to. for any tests that failed, i made the corresponding changes and tested them both
//   through the suite it created and as a user to make sure they worked properly. as for the
//   refactor, it made very intelligent refactoring decisions that by and large reduced the fluff in
//   my code. after it was done, it had streamlined my implementations significantly, with some minor
//   errors (changes in logic, not actual errors) that i was able to catch in its report and fix.
//   while it overall didn't change any functionality, it made readability much better and made it
//   much easier for teammates to understand the implementation, which improves our bus factor.
/*further note, i repeatedly used this prompt for files that were related to buggy features.
  while the majority of the code is still what i originally wrote or very small syntactic changes, 
  ai still assisted and gave me output i looked at so i wanted to report the whole file in order to 
  account for those small changes, including indentation and such. */
