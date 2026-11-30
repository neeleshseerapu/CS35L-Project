export default function EventCard({ event, busy, onJoin, onLeave, onConfirm, onEdit, onCancel, showParticipants = false }) {
    const spots = `${event.participants.length} / ${event.playerLimit} players`;

    return (
        <article className="card event-card">
            <header className="event-card-header">
                <span className="card-title">{event.sport}</span>
                <span className="tag">{event.skillLevel}</span>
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
            <p className="card-meta">{event.location}</p>
            <p className="card-meta">Hosted by {event.isCreator ? 'you' : event.creatorName} · {spots}</p>
            {event.description && <p>{event.description}</p>}

            {showParticipants && (
                <p className="card-meta">
                    Joined: {event.participants.map((participant) => participant.name).join(', ')}
                </p>
            )}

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

                    {event.isCreator && onEdit && onCancel && (
                        <>
                            <button
                                className="btn"
                                disabled={busy}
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
                  )}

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
                            Can't Make It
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
                        Join ({event.playerLimit - event.participants.length} spots left)
                    </button>
                )}

                {!event.isCreator && !event.joined && event.isFull && (
                    <button className="btn" disabled title="This event is full">
                        Join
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
            </>
        )}
        </div>
        </article>
    );
}
