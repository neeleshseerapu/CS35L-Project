import { Router } from "express";
import supabase from "./db.js";

const router = Router();

function serialize(row) {
   return {
      id: row.id,
      type: row.type,
      eventId: row.event_id,
      body: row.body,
      createdAt: row.created_at,
      read: Boolean(row.read_at),
   };
}

// drop users who turned off event notifications
async function keepEventSubscribers(usernames) {
   if (usernames.length === 0) return [];

   const { data, error } = await supabase
      .from("profiles")
      .select("username")
      .in("username", usernames)
      .eq("event_notifications", true);

   if (error) throw error;
   return data.map(({ username }) => username);
}

async function insertNotifications(usernames, { type, eventId = null, body }) {
   if (usernames.length === 0) return;

   const { error } = await supabase.from("notifications").insert(
      usernames.map((username) => ({
         recipient: username,
         type,
         event_id: eventId,
         body,
      })),
   );

   if (error) throw error;
}

// failed notification shouldn't break the action that triggered it
async function deliver(recipients, details, { eventSettingApplies }) {
   try {
      let usernames = [...new Set(recipients)];
      if (eventSettingApplies)
         usernames = await keepEventSubscribers(usernames);
      await insertNotifications(usernames, details);
   } catch (err) {
      console.error("Could not create notifications:", err.message);
   }
}

export function notify(recipients, details) {
   return deliver(recipients, details, { eventSettingApplies: false });
}

// same as notify but respects event notification setting
export function notifyAboutEvent(recipients, details) {
   return deliver(recipients, details, { eventSettingApplies: true });
}

router.get("/", async (req, res) => {
   const { data, error } = await supabase
      .from("notifications")
      .select("id, type, event_id, body, created_at, read_at")
      .eq("recipient", req.username)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });

   if (error) {
      return res
         .status(500)
         .json({ error: "Could not load your notifications." });
   }

   res.json(data.map(serialize));
});

// head: true returns just the count, no rows
router.get("/unread-count", async (req, res) => {
   const { count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient", req.username)
      .is("read_at", null);

   if (error) {
      return res
         .status(500)
         .json({ error: "Could not load your notifications." });
   }

   res.json({ unreadCount: count });
});

// only marks up to the given time so anything newer stays unread
router.post("/read", async (req, res) => {
   const through = req.body?.through;

   if (typeof through !== "string" || isNaN(new Date(through))) {
      return res.status(400).json({ error: "Invalid notification time." });
   }

   const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("recipient", req.username)
      .is("read_at", null)
      .lte("created_at", through);

   if (error) {
      return res
         .status(500)
         .json({ error: "Could not mark your notifications as read." });
   }

   res.json({ message: "Marked as read." });
});

router.get("/settings", async (req, res) => {
   const { data, error } = await supabase
      .from("profiles")
      .select("event_notifications")
      .eq("username", req.username)
      .maybeSingle();

   if (error) {
      return res.status(500).json({ error: "Could not load your settings." });
   }
   if (!data) {
      return res.status(404).json({ error: "Profile not found." });
   }

   res.json({ eventNotifications: data.event_notifications });
});

router.put("/settings", async (req, res) => {
   const eventNotifications = req.body?.eventNotifications;

   if (typeof eventNotifications !== "boolean") {
      return res.status(400).json({ error: "Invalid notification setting." });
   }

   const { data, error } = await supabase
      .from("profiles")
      .update({ event_notifications: eventNotifications })
      .eq("username", req.username)
      .select("event_notifications")
      .maybeSingle();

   if (error) {
      return res.status(500).json({ error: "Could not save your settings." });
   }
   if (!data) {
      return res.status(404).json({ error: "Profile not found." });
   }

   res.json({ eventNotifications: data.event_notifications });
});

export default router;
