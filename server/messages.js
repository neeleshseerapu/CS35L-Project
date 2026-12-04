import { Router } from 'express';
import supabase from './db.js';
import { notifyMessage } from './socialNotifications.js';
import { findFriendship, friendStatus } from './friends.js';

const router = Router();

const MAX_LENGTH = 2000;
const VIEWING_WINDOW_MS = 8000;

// who has which chat open, so we don't notify them
const lastViewedAt = new Map();

const viewKey = (viewer, other) => `${viewer}|${other}`;

function markViewing(viewer, other) {
    lastViewedAt.set(viewKey(viewer, other), Date.now());
}

// the client polls every 5s, so a load in the last 8s means the chat is open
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

// sends the 400/404 itself and returns null if the user can't be messaged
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

// inbox: one entry per person with the latest message and unread count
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

// full thread, marks their messages as read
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
                .lte('created_at', data[0].created_at); // only what was just loaded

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

        // notify only on the first unread message and if the chat isn't open
        if (!alreadyWaiting && !isViewing(other.username, req.username)) {
            await notifyMessage(req.username, other.username);
        }

        res.status(201).json(serialize(data, req.username));
    } catch {
        res.status(500).json({ error: 'Could not send the message.' });
    }
});

export default router;
