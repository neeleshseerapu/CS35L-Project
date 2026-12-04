import { useState } from 'react'

// Escapes characters that would otherwise break the .ics file.
const escapeCalendarText = (text) =>
    String(text ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/[;,]/g, (character) => '\\' + character);

export default function EventCard({ event, busy, onJoin, onLeave, onConfirm, onEdit, onCancel, showParticipants = false }) {
    const spots = `${event.participants.length} / ${event.playerLimit} players`;
    const spotsLeft = event.playerLimit - event.participants.length;
    // Shows the warning at 2 spots left or 10% of the limit, whichever is bigger.
    const warningSpotsLeft = Math.max(2, 0.1 * event.playerLimit)
    // This is set once when the card first renders, so the countdown doesn't update live.
    const [now] = useState(Date.now)
    const timeLeftTillEvent = ((new Date(event.startsAt)) - now) / (1000 * 60)
    const daysLeft = Math.trunc(timeLeftTillEvent / 1440)
    const hoursLeft = Math.trunc(timeLeftTillEvent / 60)
    const minutesLeft = Math.trunc(timeLeftTillEvent)

    const formatDate = (date) => {
        return new Date(date).toISOString().replace(/-|:|\.\d\d\d/g, '');
    };

    // Builds a two-hour calendar invite (.ics) and downloads it.
    function downloadCal(event) {
        const start = new Date(event.startsAt);
        const end = (new Date(start)).getTime() + 2 * 60 * 60 * 1000;

        // [GenAI Use] Prompt: "Here's some starter code for downloading an .ics file.
        //     Help me set up the calendar content for our events: what fields do I need,
        //     like the ID, timestamp, start and end, title, description and location?
        //     Leave the values as TODOs so I can fill them in." Follow-up: "Switch these
        //     lines to single quotes with + instead of backticks to match our style."
        // [GenAI Use] LLM Response Start
        // const icsContent = [
        //     'BEGIN:VCALENDAR',
        //     'VERSION:2.0',
        //     'BEGIN:VEVENT',
        //     `UID:${/* TODO */}`,
        //     `DTSTAMP:${/* TODO */}`,
        //     `DTSTART:${/* TODO */}`,
        //     `DTEND:${/* TODO */}`,
        //     `SUMMARY:${/* TODO */}`,
        //     `DESCRIPTION:${/* TODO */}`,
        //     `LOCATION:${/* TODO */}`,
        //     'END:VEVENT',
        //     'END:VCALENDAR',
        // ].join('\r\n');
        //
        // Follow-up output:
        //     'UID:' + event.id,
        //     'DTSTAMP:' + formatDate(now),
        //     'DTSTART:' + formatDate(start),
        //     'DTEND:' + formatDate(end),
        //     'SUMMARY:' + event.sport + ' pickup game',
        //     'DESCRIPTION:' + (event.description ?? ''),
        //     'LOCATION:' + event.location,
        // [GenAI Use] LLM Response End
        // [GenAI Use] Reflection: Adapted my starter download code around this and
        //     filled in the event details myself. Added text escaping later so commas and
        //     new lines don't break the file.
        const icsContent = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'BEGIN:VEVENT',
            'UID:' + event.id,
            'DTSTAMP:' + formatDate(now),
            'DTSTART:' + formatDate(start),
            'DTEND:' + formatDate(end),
            'SUMMARY:' + escapeCalendarText(event.sport + ' pickup game'),
            'DESCRIPTION:' + escapeCalendarText(event.description),
            'LOCATION:' + escapeCalendarText(event.location),
            'END:VEVENT',
            'END:VCALENDAR',
        ].join('\r\n');

        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = event.sport + '.ics';
        link.click();

        URL.revokeObjectURL(url);
    }

    return (
        <article className="card event-card">
            <header className="event-card-header">
                <span className="card-title">{event.sport}</span>
                <span className="tag">{event.skillLevel}</span>
                {spotsLeft > 0 && spotsLeft <= warningSpotsLeft && !event.isCancelled && (
                    <span className="tag tag-almost-full">{spotsLeft} spot{spotsLeft > 1 ? 's' : ''} left!</span>
                )}
               {event.isFull && !event.isCancelled && (
                    <span className="tag tag-full">Full</span>
              )}
               {event.isCancelled && (
                     <span className="tag tag-cancelled">Canceled</span>
               )}
            </header>

            <p className="card-meta">
                {new Date(event.startsAt).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}
            </p>
            {!event.isCancelled && (
                <p className="card-meta">
                    {daysLeft >= 1
                        ? 'Starts in ' + daysLeft + ' day' + (daysLeft > 1 ? 's' : '')
                        : hoursLeft >= 1
                            ? 'Starts in ' + hoursLeft + ' hour' + (hoursLeft > 1 ? 's' : '')
                            : minutesLeft >= 1
                                ? 'Starts in ' + minutesLeft + ' minute' + (minutesLeft > 1 ? 's' : '')
                                : 'Starting now'}
                </p>
            )}
            <p className="card-meta">{event.location}</p>
            <p className="card-meta">Hosted by {event.isCreator ? 'you' : event.creatorName} · {spots}</p>
            {event.description && <p>{event.description}</p>}

            {showParticipants && (
                <p className="card-meta">
                    Joined: {event.participants.map((participant) => participant.name).join(', ')}
                </p>
            )}

            {/* Only the host sees who has confirmed. */}
            {event.isCreator && <p className="hint">{event.confirmedCount} / {event.participants.length} confirmed</p>}
            {event.isCreator && (
                <table className="attendance-table">
                    <thead>
                        <tr>
                            <th>Player</th>
                            <th>Going</th>
                        </tr>
                    </thead>
                    <tbody>
                        {event.participants.map((participant) => (
                            <tr key={participant.username}>
                                <td>{participant.name}</td>
                                <td>{event.confirmedNames.some((entry) => entry.username === participant.username) ? '✓' : '–'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {/* Which buttons show depends on whether you're the host, joined,
                or on the waitlist. */}
            <div className="event-card-actions">
                {event.isCancelled ? (
                     <span className="cancelled-message">
                        This event has been canceled.
                    </span>
                ) : (
                    <>
                        {event.isCreator && (
                            <span className="hint">Your event</span>
                    )}

                    {/* [GenAI Use] Prompt: How can I display the edit and
                    cancel buttons only for the event organizer?
                    [GenAI Use] LLM Response Start */}
                    {event.isCreator && onEdit && onCancel && (
                        <>
                            <button
                                className="btn"
                                disabled= {
                                  /* [GenAI Use] Prompt: How can I disable a button
           while an API request is processing?
           [GenAI Use] LLM Response Start */
                                    busy
                                            /* [GenAI Use] LLM Response End
           [GenAI Use] Reflection: This helps prevent
           repeated requests while an action is processing. */
                                }
                                onClick={() => onEdit(event)}
                            >
                                Edit Event
                            </button>

                            <button
                                className="btn cancel-event-btn"
                                disabled={busy}
                                onClick={() => onCancel(event)}
                            >
                                Cancel Event
                            </button>
                        </>
                  )}{/* [GenAI Use] LLM Response End
                    [GenAI Use] Reflection: This keeps the edit and
                    cancel controls visible only to the organizer. */}

                  {!event.isCreator && event.joined && (
                      <>
                         <button
                            className="btn"
                            disabled={busy || event.confirmed}
                            onClick={() => onConfirm(event)}
                         >
                            {event.confirmed ? 'Going ✓' : 'Going'}
                         </button>

                         <button
                            className="btn btn-secondary"
                            disabled={busy}
                            onClick={() => onLeave(event)}
                         >
                            Leave
                         </button>
                    </>
                )}

                {!event.isCreator && !event.joined && !event.isFull && (
                    <button
                        className="btn"
                        disabled={busy}
                        onClick={() => onJoin(event)}
                    >
                        Join ({spotsLeft} spot{(spotsLeft > 1) ? 's' : ''} left)
                    </button>
                )}

                {!event.isCreator && !event.joined && event.isFull && !event.isWaitlisted && (
                    <button
                        className="btn"
                        disabled={busy}
                        onClick={() => onJoin(event)}
                    >
                        Join Waitlist ({event.waitlistCount} waiting)
                    </button>
                )}

                {!event.isCreator && !event.joined && event.isFull && event.isWaitlisted && (
                    <button
                        className="btn"
                        disabled={busy}
                        onClick={() => onLeave(event)}
                    >
                        Drop Waitlist (#{event.waitlistPosition} in line)
                    </button>
                )}

                {(event.isCreator || event.joined) && (
                    <>
                        <button
                            className="btn"
                            disabled={busy}
                            onClick={() => downloadCal(event)}
                        >
                            Download Calendar Invite
                        </button>
                    </>
                )}
            </>
        )}
        </div>
        </article>
    );
}
