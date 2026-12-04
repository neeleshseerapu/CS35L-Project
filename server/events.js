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
import supabase, { SPORTS, SKILL_LEVELS, LOCATIONS } from './db.js';
import {
    notifyJoined,
    notifyLeft,
    notifyPromoted,
    notifyEdited,
    notifyCancelled,
} from './eventNotifications.js';

const router = Router();

const EVENT_COLUMNS = `
    id, creator, sport, skill_level, location, starts_at, player_limit, description,
    is_cancelled,
    host:profiles!events_creator_fkey(name),
    event_participants(username, joined_at, profiles(name), confirmed)
`;

const MAX_PLAYER_LIMIT = 100;
const MAX_DESCRIPTION_LENGTH = 500;

const INVALID_UUID = '22P02';
const UNIQUE_VIOLATION = '23505';

const isUpcoming = (row) => new Date(row.starts_at) > new Date();

function joinOrder(row) {
    return [...row.event_participants].sort(
        (a, b) => new Date(a.joined_at) - new Date(b.joined_at) || a.username.localeCompare(b.username)
    );
}
// split the join queue at the player limit and build the client response
function serialize(row, username) {
    const participants = joinOrder(row);
    let waitlistPosition = Math.max(0, participants.findIndex((entry) => entry.username === username) + 1 - row.player_limit);
    const confirmedNames = participants.filter((entry, index) => index < row.player_limit && (entry.confirmed === true || entry.username === row.creator)).map((entry) => ({
        name: entry.profiles?.name ?? entry.username,
        username: entry.username,
    }));
    return {
        id: row.id,
        sport: row.sport,
        skillLevel: row.skill_level,
        location: row.location,
        startsAt: row.starts_at,
        playerLimit: row.player_limit,
        description: row.description,
        creatorUsername: row.creator,
        creatorName: row.host?.name ?? row.creator,
        isCancelled: row.is_cancelled,
        participants: participants.filter((entry, index) => index < row.player_limit).map((entry) => ({
            username: entry.username,
            name: entry.profiles?.name ?? entry.username,
        })),
        isFull: participants.length >= row.player_limit,
        isCreator: row.creator === username,
        joined: participants.some((entry) => entry.username === username && waitlistPosition === 0),
        waitlistPosition: waitlistPosition,
        isWaitlisted: waitlistPosition > 0,
        waitlistCount: Math.max(0, participants.length - row.player_limit),
        confirmed: confirmedNames.some((entry) => entry.username === username),
        confirmedCount: confirmedNames.length,
        confirmedNames: confirmedNames,
    };
}

async function findEvent(id) {
    const { data, error } = await supabase
        .from('events')
        .select(EVENT_COLUMNS)
        .eq('id', id)
        .maybeSingle();

    if (error && error.code !== INVALID_UUID) throw error;
    return data ?? null;
}

// shared validation for event edits and cancellations
function validateEventOwner(event, username, res) {
    if (!event) {
        res.status(404).json({
            error: 'Event not found.'
        });
        return false;
    }

    if (event.creator !== username) {
        res.status(403).json({
            error: 'Only the event organizer can modify this event.'
        });
        return false;
    }

    if (event.is_cancelled) {
        res.status(409).json({
            error: 'This event has already been canceled.'
        });
        return false;
    }

    if (!isUpcoming(event)) {
        res.status(400).json({
            error: 'This event has already started.'
        });
        return false;
    }

    return true;
}
// use the original join order to identify who gets the open spot
async function announceLeave(event, username) {
    if (event.is_cancelled) return;

    const order = joinOrder(event);
    const waitlisted = order.findIndex((entry) => entry.username === username) >= event.player_limit;
    const promoted = waitlisted ? null : order[event.player_limit];

    await notifyLeft(event, username, waitlisted);
    if (promoted) await notifyPromoted(event, promoted.username);
}
// treat search wildcards as literal characters
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

router.get('/', async (req, res) => {
    const { sport, skill, location, from, to } = req.query;
    const fromDate = from ? new Date(from) : null;
    const toDate = to ? new Date(to) : null;

    if ((sport && !SPORTS.includes(sport)) || (skill && !SKILL_LEVELS.includes(skill))) {
        return res.status(400).json({ error: 'Invalid sport or experience level.' });
    }
    if ((fromDate && isNaN(fromDate)) || (toDate && isNaN(toDate))) {
        return res.status(400).json({ error: 'Invalid date filter.' });
    }

    let query = supabase
        .from('events')
        .select(EVENT_COLUMNS)
        .gt('starts_at', new Date().toISOString())
        .order('starts_at', { ascending: true });

    if (sport) query = query.eq('sport', sport);
    if (skill) query = query.eq('skill_level', skill);
    if (typeof location === 'string' && location.trim()) {
        query = query.ilike('location', `%${escapeLike(location.trim())}%`);
    }
    if (fromDate) query = query.gte('starts_at', fromDate.toISOString());
    if (toDate) query = query.lt('starts_at', toDate.toISOString());

    const { data, error } = await query;

    if (error) {
        return res.status(500).json({ error: 'Could not load events.' });
    }

    res.json(data.map((row) => serialize(row, req.username)));
});

router.get('/mine', async (req, res) => {
    const { data: memberships, error: membershipError } = await supabase
        .from('event_participants')
        .select('event_id')
        .eq('username', req.username);

    if (membershipError) {
        return res.status(500).json({ error: 'Could not load your events.' });
    }
    if (memberships.length === 0) {
        return res.json([]);
    }

    const { data, error } = await supabase
        .from('events')
        .select(EVENT_COLUMNS)
        .in('id', memberships.map((entry) => entry.event_id))
        .gt('starts_at', new Date().toISOString())
        .order('starts_at', { ascending: true });

    if (error) {
        return res.status(500).json({ error: 'Could not load your events.' });
    }

    res.json(data.map((row) => serialize(row, req.username)));
});

router.post('/', async (req, res) => {
    const { sport, skillLevel, location, startsAt, playerLimit, description } = req.body ?? {};
    const limit = Number(playerLimit);
    const start = new Date(startsAt);
    const details = typeof description === 'string' ? description.trim() : '';

    if (!sport || !skillLevel || !location || !startsAt || !playerLimit) {
        return res.status(400).json({ error: 'Please fill out all required fields.' });
    }
    if (!SPORTS.includes(sport) || !SKILL_LEVELS.includes(skillLevel)) {
        return res.status(400).json({ error: 'Invalid sport or experience level.' });
    }
    if (!LOCATIONS.includes(location)) {
        return res.status(400).json({ error: 'Please select a valid location.' });
    }
    if (isNaN(start) || start <= new Date()) {
        return res.status(400).json({ error: 'Please choose a time in the future.' });
    }
    if (!Number.isInteger(limit) || limit < 2 || limit > MAX_PLAYER_LIMIT) {
        return res.status(400).json({ error: `Player limit must be between 2 and ${MAX_PLAYER_LIMIT}.` });
    }
    if (details.length > MAX_DESCRIPTION_LENGTH) {
        return res.status(400).json({
            error: `The description can be at most ${MAX_DESCRIPTION_LENGTH} characters.`,
        });
    }

    const { data: created, error: createError } = await supabase
        .from('events')
        .insert({
            creator: req.username,
            sport,
            skill_level: skillLevel,
            location,
            starts_at: start.toISOString(),
            player_limit: limit,
            description: details,
        })
        .select('id')
        .single();

    if (createError) {
        return res.status(500).json({ error: 'Could not create the event.' });
    }

    const { error: joinError } = await supabase
        .from('event_participants')
        .insert({ event_id: created.id, username: req.username });
    // undo event creation if the organizer cannot join
    if (joinError) {
        await supabase.from('events').delete().eq('id', created.id);
        return res.status(500).json({ error: 'Could not create the event.' });
    }

    try {
        res.status(201).json(serialize(await findEvent(created.id), req.username));
    } catch {
        res.status(500).json({ error: 'The event was created but could not be loaded.' });
    }
});

router.post('/:id/join', async (req, res) => {
    try {
        const event = await findEvent(req.params.id);

        if (!event) {
            return res.status(404).json({ error: 'Event not found.' });
        }
        // Canceled events cannot accept new participants.
        if (event.is_cancelled) {
            return res.status(409).json({
                error: 'This event has been canceled.'
            });
        }
        if (!isUpcoming(event)) {
            return res.status(400).json({ error: 'This event has already started.' });
        }
        if (event.event_participants.some((entry) => entry.username === req.username)) {
            return res.status(409).json({ error: 'You have already joined this event.' });
        }

        const { error } = await supabase
            .from('event_participants')
            .insert({ event_id: event.id, username: req.username });

        if (error?.code === UNIQUE_VIOLATION) {
            return res.status(409).json({ error: 'You have already joined this event.' });
        }
        if (error) throw error;

        const updated = await findEvent(event.id);
        const joined = serialize(updated, req.username);

        await notifyJoined(updated, req.username, joined.isWaitlisted);

        res.json(joined);
    } catch {
        res.status(500).json({ error: 'Could not join the event.' });
    }
});

router.delete('/:id/join', async (req, res) => {
    try {
        const event = await findEvent(req.params.id);

        if (!event) {
            return res.status(404).json({ error: 'Event not found.' });
        }
        if (!isUpcoming(event)) {
            return res.status(400).json({ error: 'This event has already started.' });
        }
        if (event.creator === req.username) {
            return res.status(400).json({ error: 'You cannot leave an event you created.' });
        }
        if (!event.event_participants.some((entry) => entry.username === req.username)) {
            return res.status(409).json({ error: 'You have not joined this event.' });
        }

        const { error } = await supabase
            .from('event_participants')
            .delete()
            .eq('event_id', event.id)
            .eq('username', req.username);

        if (error) throw error;

        await announceLeave(event, req.username);

        res.json(serialize(await findEvent(event.id), req.username));
    } catch {
        res.status(500).json({ error: 'Could not leave the event.' });
    }
});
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

router.put('/:id/attendance', async (req, res) => {
    try {
        const event = await findEvent(req.params.id);

        // [GenAI Use] Prompt: "The attendance route crashes with a 500 if the event ID
        //     doesn't exist, because serialize runs before the check. Can you reorder it
        //     so it returns 404 first?"
        // [GenAI Use] LLM Response Start
        if (!event) {
            return res.status(404).json({ error: 'Event not found.' });
        }
        // [GenAI Use] LLM Response End
        // [GenAI Use] Reflection: Bad event IDs now get "Event not found." instead of
        //     crashing.

        if (event.is_cancelled) {
            return res.status(409).json({error: 'This event has been canceled.'});
        }

        const eventDetails = await serialize(event, req.username);

        if (!isUpcoming(event)) {
            return res.status(400).json({ error: 'This event has already started.' });
        }
        if (!event.event_participants.some((entry) => entry.username === req.username && !eventDetails.isWaitlisted)) {
            return res.status(409).json({ error: 'You have not joined this event.' });
        }

        const { error } = await supabase
            .from('event_participants')
            .update({confirmed: true})
            .eq('event_id', event.id)
            .eq('username', req.username);

        if (error) throw error;

        // [GenAI Use] Prompt: "After confirming, the response still shows the player
        //     as not confirmed since it's built before the update. How do I send back the
        //     updated event?"
        // [GenAI Use] LLM Response Start
        res.json(serialize(await findEvent(event.id), req.username));
        // [GenAI Use] LLM Response End
        // [GenAI Use] Reflection: Clicking Going now updates the card and the host's
        //     confirmed count right away.
    } catch {
        res.status(500).json({ error: 'Could not confirm event attendance.' });   // change the message
    }
});

router.patch('/:id', async (req, res) => {
    try {
        const event = await findEvent(req.params.id);

        if (!validateEventOwner(event, req.username, res)) {
            return;
        }

        const { location, startsAt, description } = req.body ?? {};
        const start = new Date(startsAt);
        // allow existing locations even if they are no longer listed
        const knownLocation = LOCATIONS.includes(location) || location === event.location;

        if (typeof location !== 'string' || !knownLocation) {
            return res.status(400).json({
                error: 'Please select a valid location.'
            });
        }

        if (!startsAt || isNaN(start) || start <= new Date()) {
            return res.status(400).json({
                error: 'Please choose a time in the future.'
            });
        }

        if (typeof description !== 'string') {
            return res.status(400).json({
                error: 'Invalid event description.'
            });
        }

        if (description.trim().length > MAX_DESCRIPTION_LENGTH) {
            return res.status(400).json({
                error: `The description can be at most ${MAX_DESCRIPTION_LENGTH} characters.`
            });
        }

        const { data, error } = await supabase
            .from('events')
            .update({
                location,
                starts_at: start.toISOString(),
                description: description.trim()
            })
            .eq('id', event.id)
            .eq('creator', req.username)
            .eq('is_cancelled', false)
            .gt('starts_at', new Date().toISOString())
            .select('id')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(409).json({
                error: 'This event can no longer be edited.'
            });
        }

        const updated = await findEvent(event.id);

        await notifyEdited(event, updated);

        res.json(serialize(updated, req.username));
    } catch {
        res.status(500).json({
            error: 'Could not update the event.'
        });
    }
});

// preserve participant history by marking the event as canceled
router.patch('/:id/cancel', async (req, res) => {
    try {
        const event = await findEvent(req.params.id);

        if (!validateEventOwner(event, req.username, res)) {
            return;
        }

        const { data, error } = await supabase
            .from('events')
            .update({ is_cancelled: true })
            .eq('id', event.id)
            .eq('creator', req.username)
            .eq('is_cancelled', false)
            .gt('starts_at', new Date().toISOString())
            .select('id')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(409).json({
                error: 'This event can no longer be canceled.'
            });
        }

        await notifyCancelled(event);

        res.json(serialize(await findEvent(event.id), req.username));
    } catch {
        res.status(500).json({
            error: 'Could not cancel the event.'
        });
    }
});

export default router;
