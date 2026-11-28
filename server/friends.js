import { Router } from "express";
import supabase from "./db.js";

const router = Router();

// Same rule signup uses. RegEx before a username goes inside a filter string.
const USERNAME = /^[a-z0-9_]{3,20}$/;

// The one friendship row between two players, bidirection (or null).
export async function findFriendship(me, other) {
  const { data, error } = await supabase
    .from("friendships")
    .select("requester, addressee, status")
    .or(
      `and(requester.eq.${me},addressee.eq.${other}),and(requester.eq.${other},addressee.eq.${me})`,
    )
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function friendStatus(row, me) {
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  return row.requester === me ? "request_sent" : "request_received";
}

router.get("/", async (req, res) => {
  const { data, error } = await supabase
    .from("friendships")
    .select(
      "requester, addressee, status, " +
        "requester_profile:profiles!friendships_requester_fkey(name), " +
        "addressee_profile:profiles!friendships_addressee_fkey(name)",
    )
    .or(`requester.eq.${req.username},addressee.eq.${req.username}`);

  if (error)
    return res.status(500).json({ error: "Could not load your friends." });

  const friends = [],
    incoming = [],
    outgoing = [];
  for (const row of data) {
    const iSent = row.requester === req.username;
    const other = iSent
      ? {
          username: row.addressee,
          name: row.addressee_profile?.name ?? row.addressee,
        }
      : {
          username: row.requester,
          name: row.requester_profile?.name ?? row.requester,
        };

    if (row.status === "accepted") friends.push(other);
    else if (iSent) outgoing.push(other);
    else incoming.push(other);
  }

  const byName = (a, b) => a.name.localeCompare(b.name);
  res.json({
    friends: friends.sort(byName),
    incoming: incoming.sort(byName),
    outgoing: outgoing.sort(byName),
  });
});

export default router;
