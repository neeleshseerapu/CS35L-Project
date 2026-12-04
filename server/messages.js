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
import { Router } from 'express';
import supabase from './db.js';
import { notifyMessage } from './socialNotifications.js';
import { findFriendship, friendStatus } from './friends.js';

const router = Router();

const MAX_LENGTH = 2000;
const VIEWING_WINDOW_MS = 8000;

// Tracks who has which chat open, so we don't notify people about messages they're already seeing.
const lastViewedAt = new Map();

const viewKey = (viewer, other) => `${viewer}|${other}`;

function markViewing(viewer, other) {
    lastViewedAt.set(viewKey(viewer, other), Date.now());
}

// The client checks every 5 seconds, so if the chat loaded in the last 8 seconds, it's still open.
function isViewing(viewer, other) {
    const viewedAt = lastViewedAt.get(viewKey(viewer, other)) ?? 0;
    return Date.now() - viewedAt < VIEWING_WINDOW_MS;
}

async function hasUnreadFrom(sender, recipient) {
    const { count, error } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('sender', sender)
        .eq('recipient', recipient)
        .is('read_at', null);

    return !error && count > 0;
}

async function areFriends(me, other) {
    return friendStatus(await findFriendship(me, other), me) === 'friends';
}

const newestFirst = (a, b) =>
    new Date(b.created_at) - new Date(a.created_at) || b.id.localeCompare(a.id);

function serialize(row, username) {
    return {
        id: row.id,
        body: row.body,
        createdAt: row.created_at,
        mine: row.sender === username,
    };
}

// Sends the 400 or 404 response itself and returns null if this user can't be messaged.
async function findOtherPlayer(req, res) {
    if (req.params.username === req.username) {
        res.status(400).json({ error: 'You cannot message yourself.' });
        return null;
    }

    const { data, error } = await supabase
        .from('profiles')
        .select('username, name')
        .eq('username', req.params.username)
        .maybeSingle();

    if (error) throw error;
    if (!data) {
        res.status(404).json({ error: 'Player not found.' });
        return null;
    }

    return data;
}

// The inbox, with one entry per person showing the latest message and unread count.
router.get('/', async (req, res) => {
    const [sent, received] = await Promise.all([
        supabase
            .from('messages')
            .select('id, sender, recipient, body, created_at, read_at, other:profiles!messages_recipient_fkey(name)')
            .eq('sender', req.username)
            .order('created_at', { ascending: false }),
        supabase
            .from('messages')
            .select('id, sender, recipient, body, created_at, read_at, other:profiles!messages_sender_fkey(name)')
            .eq('recipient', req.username)
            .order('created_at', { ascending: false }),
    ]);

    if (sent.error || received.error) {
        return res.status(500).json({ error: 'Could not load your conversations.' });
    }

    const conversations = new Map();

    for (const row of [...sent.data, ...received.data].sort(newestFirst)) {
        const mine = row.sender === req.username;
        const username = mine ? row.recipient : row.sender;

        if (!conversations.has(username)) {
            conversations.set(username, {
                username,
                name: row.other?.name ?? username,
                lastMessage: serialize(row, req.username),
                unreadCount: 0,
            });
        }
        if (!mine && !row.read_at) {
            conversations.get(username).unreadCount += 1;
        }
    }

    res.json([...conversations.values()]);
});

// Returns the full conversation and marks the other person's messages as read.
router.get('/:username', async (req, res) => {
    try {
        const other = await findOtherPlayer(req, res);
        if (!other) return;

        const pair = [req.username, other.username];

        const { data, error } = await supabase
            .from('messages')
            .select('id, sender, body, created_at, read_at')
            .in('sender', pair)
            .in('recipient', pair)
            .order('created_at', { ascending: false })
            .order('id', { ascending: false });

        if (error) throw error;

        const hasUnread = data.some((row) => row.sender === other.username && !row.read_at);

        if (hasUnread) {
            const { error: readError } = await supabase
                .from('messages')
                .update({ read_at: new Date().toISOString() })
                .eq('sender', other.username)
                .eq('recipient', req.username)
                .is('read_at', null)
                .lte('created_at', data[0].created_at); // Only mark the messages we just loaded.

            if (readError) throw readError;
        }

        markViewing(req.username, other.username);

        res.json({
            player: other,
            canMessage: await areFriends(req.username, other.username),
            messages: data.reverse().map((row) => serialize(row, req.username)),
        });
    } catch {
        res.status(500).json({ error: 'Could not load this conversation.' });
    }
});

router.post('/:username', async (req, res) => {
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';

    if (!body) {
        return res.status(400).json({ error: 'Please enter a message.' });
    }
    if (body.length > MAX_LENGTH) {
        return res.status(400).json({ error: `Messages can be at most ${MAX_LENGTH} characters.` });
    }

    try {
        const other = await findOtherPlayer(req, res);
        if (!other) return;

        if (!(await areFriends(req.username, other.username))) {
            return res.status(403).json({ error: 'You can only message your friends.' });
        }

        const alreadyWaiting = await hasUnreadFrom(req.username, other.username);

        const { data, error } = await supabase
            .from('messages')
            .insert({ sender: req.username, recipient: other.username, body })
            .select('id, sender, body, created_at')
            .single();

        if (error) throw error;

        // Only notify on the first unread message, and only if they don't already
        // have the chat open.
        if (!alreadyWaiting && !isViewing(other.username, req.username)) {
            await notifyMessage(req.username, other.username);
        }

        res.status(201).json(serialize(data, req.username));
    } catch {
        res.status(500).json({ error: 'Could not send the message.' });
    }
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
