import { Router } from "express";
import supabase from "./db.js";
import { notifyFriendRequest } from "./socialNotifications.js";

const router = Router();

const USERNAME = /^[a-z0-9_]{3,20}$/;
// [GenAI Use] Prompt: "show me the steps for step 3" [US12 friends backend:
// friendship lookup, friends list, send and accept routes]
// one row per pair, so check both directions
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
// I added this myself because the way the friend request
// is created
// not a part of genAI
// status from my side of the friendship
export function friendStatus(row, me) {
   if (!row) return "none";
   if (row.status === "accepted") return "friends";
   return row.requester === me ? "request_sent" : "request_received";
}
// not a part of genAI

// sort my friendships into friends, incoming and outgoing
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

router.post("/requests/:username", async (req, res) => {
   if (!(await checkOtherPlayer(req, res))) return;
   const other = req.params.username;

   const status = friendStatus(
      await findFriendship(req.username, other),
      req.username,
   );
   if (status === "friends")
      return res.status(409).json({ error: "You are already friends." });
   if (status === "request_sent")
      return res
         .status(409)
         .json({ error: "Your friend request is already pending." });
   if (status === "request_received")
      return res.status(409).json({
         error: "They already sent you a request. Accept it instead.",
      });

   const { error } = await supabase
      .from("friendships")
      .insert({ requester: req.username, addressee: other, status: "pending" });
   if (error) {
      if (error.code === "23505") {
         return res
            .status(409)
            .json({ error: "Your friend request is already pending." });
      }
      return res
         .status(500)
         .json({ error: "Could not send the friend request." });
   }
   await notifyFriendRequest(req.username, other);
   res.status(201).json({ friendStatus: "request_sent" });
});

// accept their request to me
router.post("/requests/:username/accept", async (req, res) => {
   if (!(await checkOtherPlayer(req, res))) return;
   const { data, error } = await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("requester", req.params.username)
      .eq("addressee", req.username)
      .eq("status", "pending")
      .select();
   if (error)
      return res.status(500).json({ error: "Could not accept the request." });
   if (data.length === 0)
      return res
         .status(404)
         .json({ error: "No pending request from this player." });
   res.json({ friendStatus: "friends" });
});

//sends the error itself and returns false if player is invalid
async function checkOtherPlayer(req, res) {
   const other = req.params.username;
   if (!USERNAME.test(other)) {
      res.status(404).json({ error: "Player not found." });
      return false;
   }
   if (other === req.username) {
      res.status(400).json({ error: "You cannot friend yourself." });
      return false;
   }
   const { data, error } = await supabase
      .from("profiles")
      .select("username")
      .eq("username", other)
      .maybeSingle();
   if (error) throw error;
   if (!data) {
      res.status(404).json({ error: "Player not found." });
      return false;
   }
   return true;
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: The friendships table stores one row per pair, so
// findFriendship checks both directions and friendStatus turns that row into
// my point of view. Putting the shared checks in checkOtherPlayer kept every
// route short. I tested each route in the browser console: sending twice gave
// 409, a fake username gave 404, and friending myself gave 400. I cleaned up
// the comments and added braces around the 23505 duplicate check for readability.

// shared by decline and remove, only deletes rows with the given status
async function deleteFriendship(req, res, status, notFoundMessage) {
   if (!(await checkOtherPlayer(req, res))) return;
   const me = req.username;
   const other = req.params.username;
   const { data, error } = await supabase
      .from("friendships")
      .delete()
      .eq("status", status)
      .or(
         `and(requester.eq.${me},addressee.eq.${other}),and(requester.eq.${other},addressee.eq.${me})`,
      )
      .select();
   if (error)
      return res
         .status(500)
         .json({ error: "Something went wrong. Please try again." });
   if (data.length === 0)
      return res.status(404).json({ error: notFoundMessage });
   res.json({ friendStatus: "none" });
}

router.delete("/requests/:username", (req, res) =>
   deleteFriendship(
      req,
      res,
      "pending",
      "No pending request with this player.",
   ),
);

router.delete("/:username", (req, res) =>
   deleteFriendship(
      req,
      res,
      "accepted",
      "You are not friends with this player.",
   ),
);

export default router;
