import { Router } from 'express';
import supabase from './db.js';
import { findFriendship, friendStatus } from './friends.js';

const router = Router();

const USERNAME = /^[a-z0-9_]{3,20}$/;
const UNIQUE_VIOLATION = '23505';
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;

const involving = (username) => `requester.eq.${username},addressee.eq.${username}`;

const otherSide = (row, me) => (row.requester === me ? row.addressee : row.requester);

const isCoordinate = (value, limit) =>
    typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit;
// determine sharing status from the current user's perspective
function shareStatus(row, me) {
    if (!row) return 'none';
    if (row.status === 'accepted') return 'sharing';
    return row.requester === me ? 'request_sent' : 'request_received';
}

function serializeLocation(row) {
    if (!row) return null;
    return {
        latitude: row.latitude,
        longitude: row.longitude,
        updatedAt: row.updated_at,
    };
}
// find a sharing request regardless of who initiated it
async function findShare(me, other) {
    const pair = [me, other];
    const { data, error } = await supabase
        .from('location_shares')
        .select('requester, addressee, status')
        .in('requester', pair)
        .in('addressee', pair)
        .maybeSingle();

    if (error) throw error;
    return data;
}

async function isSharing(username) {
    const { count, error } = await supabase
        .from('location_shares')
        .select('requester', { count: 'exact', head: true })
        .eq('status', 'accepted')
        .or(involving(username));

    if (error) throw error;
    return count > 0;
}
// remove stored coordinates when the last active share ends
async function forgetLocationIfUnshared(username) {
    if (await isSharing(username)) return;

    const { error } = await supabase
        .from('user_locations')
        .delete()
        .eq('username', username);

    if (error) throw error;
}

async function checkFriend(req, res) {
    const other = req.params.username;

    if (!USERNAME.test(other)) {
        res.status(404).json({ error: 'Player not found.' });
        return false;
    }
    if (other === req.username) {
        res.status(400).json({ error: 'You cannot share your location with yourself.' });
        return false;
    }

    const friendship = await findFriendship(req.username, other);

    if (friendStatus(friendship, req.username) !== 'friends') {
        res.status(403).json({ error: 'You can only share locations with friends.' });
        return false;
    }

    return true;
}

router.get('/', async (req, res) => {
    try {
        const me = req.username;

        const [friendships, shares] = await Promise.all([
            supabase
                .from('friendships')
                .select(
                    'requester, addressee, ' +
                    'requester_profile:profiles!friendships_requester_fkey(name), ' +
                    'addressee_profile:profiles!friendships_addressee_fkey(name)'
                )
                .eq('status', 'accepted')
                .or(involving(me)),
            supabase
                .from('location_shares')
                .select('requester, addressee, status')
                .or(involving(me)),
        ]);

        if (friendships.error) throw friendships.error;
        if (shares.error) throw shares.error;

        const shareWith = new Map(shares.data.map((row) => [otherSide(row, me), row]));

        const friends = friendships.data.map((row) => {
            const username = otherSide(row, me);
            const profile = row.requester === me ? row.addressee_profile : row.requester_profile;

            return {
                username,
                name: profile?.name ?? username,
                sharing: shareStatus(shareWith.get(username), me),
                location: null,
            };
        });
        // only retrieve locations from friends with accepted sharing requests
        const visible = friends
            .filter((friend) => friend.sharing === 'sharing')
            .map((friend) => friend.username);

        const { data: locations, error } = await supabase
            .from('user_locations')
            .select('username, latitude, longitude, updated_at')
            .in('username', [me, ...visible]);

        if (error) throw error;

        const locationOf = new Map(locations.map((row) => [row.username, serializeLocation(row)]));

        for (const friend of friends) {
            if (friend.sharing === 'sharing') {
                friend.location = locationOf.get(friend.username) ?? null;
            }
        }

        res.json({
            myLocation: locationOf.get(me) ?? null,
            friends: friends.sort((a, b) => a.name.localeCompare(b.name)),
        });
    } catch {
        res.status(500).json({ error: 'Could not load friend locations.' });
    }
});

router.put('/me', async (req, res) => {
    const { latitude, longitude } = req.body ?? {};

    if (!isCoordinate(latitude, MAX_LATITUDE) || !isCoordinate(longitude, MAX_LONGITUDE)) {
        return res.status(400).json({ error: 'Invalid location.' });
    }

    try {
        // prevent location storage without an active share
        if (!(await isSharing(req.username))) {
            return res.status(409).json({ error: 'You are not sharing your location with anyone.' });
        }

        const { data, error } = await supabase
            .from('user_locations')
            .upsert({
                username: req.username,
                latitude,
                longitude,
                updated_at: new Date().toISOString(),
            })
            .select('latitude, longitude, updated_at')
            .single();

        if (error) throw error;

        res.json(serializeLocation(data));
    } catch {
        res.status(500).json({ error: 'Could not update your location.' });
    }
});

router.post('/shares/:username', async (req, res) => {
    try {
        if (!(await checkFriend(req, res))) return;

        const other = req.params.username;
        const status = shareStatus(await findShare(req.username, other), req.username);

        if (status === 'sharing') {
            return res.status(409).json({ error: 'You are already sharing locations.' });
        }
        if (status === 'request_sent') {
            return res.status(409).json({ error: 'Your request is already pending.' });
        }
        if (status === 'request_received') {
            return res.status(409).json({ error: 'They already asked you. Accept their request instead.' });
        }

        const { error } = await supabase
            .from('location_shares')
            .insert({ requester: req.username, addressee: other, status: 'pending' });

        if (error?.code === UNIQUE_VIOLATION) {
            return res.status(409).json({ error: 'Your request is already pending.' });
        }
        if (error) throw error;

        res.status(201).json({ sharing: 'request_sent' });
    } catch {
        res.status(500).json({ error: 'Could not send the location sharing request.' });
    }
});

router.post('/shares/:username/accept', async (req, res) => {
    try {
        if (!(await checkFriend(req, res))) return;

        const { data, error } = await supabase
            .from('location_shares')
            .update({ status: 'accepted' })
            .eq('requester', req.params.username)
            .eq('addressee', req.username)
            .eq('status', 'pending')
            .select('requester');

        if (error) throw error;
        if (data.length === 0) {
            return res.status(404).json({ error: 'No pending request from this friend.' });
        }

        res.json({ sharing: 'sharing' });
    } catch {
        res.status(500).json({ error: 'Could not accept the request.' });
    }
});

router.delete('/shares/:username', async (req, res) => {
    const other = req.params.username;

    if (!USERNAME.test(other)) {
        return res.status(404).json({ error: 'Player not found.' });
    }

    try {
        const pair = [req.username, other];
        const { data, error } = await supabase
            .from('location_shares')
            .delete()
            .in('requester', pair)
            .in('addressee', pair)
            .select('requester');

        if (error) throw error;
        if (data.length === 0) {
            return res.status(404).json({ error: 'You are not sharing locations with this player.' });
        }

        await forgetLocationIfUnshared(req.username);
        await forgetLocationIfUnshared(other);

        res.json({ sharing: 'none' });
    } catch {
        res.status(500).json({ error: 'Could not stop sharing. Please try again.' });
    }
});

export default router;
