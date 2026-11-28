export default function EventCard({ event, busy, onJoin, onLeave, showParticipants = false }) {
    const spots = `${event.participants.length} / ${event.playerLimit} players`;

    return (
        <article className="card event-card">
            <header className="event-card-header">
                <span className="card-title">{event.sport}</span>
                <span className="tag">{event.skillLevel}</span>
                {event.isFull && <span className="tag tag-full">Full</span>}
            </header>

            <p className="card-meta">
                {new Date(event.startsAt).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}
            </p>
            <p className="card-meta">{event.location}</p>
            <p className="card-meta">Hosted by {event.isCreator ? 'you' : event.creatorName} · {spots}</p>
            {event.description && <p>{event.description}</p>}

            {showParticipants && (
                <p className="card-meta">
                    Joined: {event.participants.map((participant) => participant.name).join(', ')}
                </p>
            )}

            <div className="event-card-actions">
                {event.isCreator && <span className="hint">Your event</span>}
                {!event.isCreator && event.joined && (
                    <button className="btn btn-secondary" disabled={busy} onClick={() => onLeave(event)}>
                        Leave
                    </button>
                )}
                {!event.isCreator && !event.joined && !event.isFull && (
                    <button className="btn" disabled={busy} onClick={() => onJoin(event)}>
                        Join ({event.playerLimit - event.participants.length} spot{event.playerLimit - event.participants.length > 1 ? 's' : ''} left)
                    </button>
                )}
                {!event.isCreator && !event.joined && event.isFull && !event.isWaitlisted && (
                    <button className="btn" disabled={busy} onClick={() => onJoin(event)}>
                        Join Waitlist ({event.waitlistCount} waiting)
                    </button>
                )}
                {!event.isCreator && !event.joined && event.isFull && event.isWaitlisted && (
                    <button className="btn" disabled={busy} onClick={() => onLeave(event)}>
                        Drop Waitlist (#{event.waitlistPosition} in line)
                    </button>
                )}
            </div>
        </article>
    );
}
