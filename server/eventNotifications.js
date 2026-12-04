import { notifyAboutEvent } from './notifications.js';

const EVENT_TIME = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Los_Angeles',
});

const formatTime = (value) => EVENT_TIME.format(new Date(value));

const describe = (event) =>
    `${event.sport} event at ${event.location} on ${formatTime(event.starts_at)}`;

const hostName = (event) => event.host?.name ?? event.creator;

function playerName(event, username) {
    const entry = event.event_participants.find((participant) => participant.username === username);
    return entry?.profiles?.name ?? username;
}

// Everyone in the event except the host.
function guests(event) {
    return event.event_participants
        .map((participant) => participant.username)
        .filter((username) => username !== event.creator);
}

// Lists what changed between the old and new version of the event.
function listChanges(before, after) {
    const changes = [];

    if (new Date(before.starts_at).getTime() !== new Date(after.starts_at).getTime()) {
        changes.push(`New time: ${formatTime(after.starts_at)}.`);
    }
    if (before.location !== after.location) {
        changes.push(`New location: ${after.location}.`);
    }
    if (before.description !== after.description) {
        changes.push('The description was updated.');
    }

    return changes;
}

export function notifyJoined(event, username, waitlisted) {
    const action = waitlisted ? 'joined the waitlist for' : 'joined';

    return notifyAboutEvent([event.creator], {
        type: 'event_joined',
        eventId: event.id,
        body: `${playerName(event, username)} ${action} your ${describe(event)}.`,
    });
}

export function notifyLeft(event, username, waitlisted) {
    const action = waitlisted ? 'left the waitlist for' : 'left';

    return notifyAboutEvent([event.creator], {
        type: 'event_left',
        eventId: event.id,
        body: `${playerName(event, username)} ${action} your ${describe(event)}.`,
    });
}

export function notifyPromoted(event, username) {
    return notifyAboutEvent([username], {
        type: 'waitlist_promoted',
        eventId: event.id,
        body: `A spot opened up, so you are off the waitlist and in the ${describe(event)}.`,
    });
}

export function notifyEdited(before, after) {
    const changes = listChanges(before, after);
    if (changes.length === 0) return;

    return notifyAboutEvent(guests(before), {
        type: 'event_edited',
        eventId: before.id,
        body: `${hostName(before)} updated the ${describe(before)}. ${changes.join(' ')}`,
    });
}

export function notifyCancelled(event) {
    return notifyAboutEvent(guests(event), {
        type: 'event_cancelled',
        eventId: event.id,
        body: `${hostName(event)} canceled the ${describe(event)}.`,
    });
}
