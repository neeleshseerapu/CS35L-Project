import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, LOCATIONS, LOCATION_SPORTS } from './api.js';
import EventCard from './EventCard.jsx';
import './Map.css';

export default function LocationPage() {
    const { name } = useParams();
    const isKnown = Object.hasOwn(LOCATIONS, name);
    const [events, setEvents] = useState(null);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState(null);
    const [actionError, setActionError] = useState('');
    const [version, setVersion] = useState(0);

    useEffect(() => {
        if (!isKnown) return;

        let cancelled = false;

        api(`/api/events?location=${encodeURIComponent(name)}`)
            .then((data) => {
                if (cancelled) return;
                setEvents(data.filter((event) => event.location === name && !event.isCancelled));
                setError('');
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err.message);
            });

        return () => {
            cancelled = true;
        };
    }, [name, isKnown, version]);

    // Joins, leaves, or confirms attendance, then reloads the events.
    async function changeEvent(event, action, method) {
        setBusyId(event.id);
        try {
            await api(`/api/events/${event.id}/${action}`, { method });
            setActionError('');
        } catch (err) {
            setActionError(err.message);
        }
        setVersion((current) => current + 1);
        setBusyId(null);
    }

    if (!isKnown) {
        return (
            <main className="page">
                <Link className="back-link" to="/map">← Back to the map</Link>
                <p className="empty">That location is not on the campus map.</p>
            </main>
        );
    }

    const createEventPath = `/events?location=${encodeURIComponent(name)}&create=1`;

    return (
        <main className="page">
            <Link className="back-link" to="/map">← Back to the map</Link>
            <h1>{name}</h1>

            <h2>Sports played here</h2>
            <p className="location-sports">
                {LOCATION_SPORTS[name].map((sport) => (
                    <span className="tag" key={sport}>{sport}</span>
                ))}
            </p>

            <h2>Upcoming events</h2>
            <div className="location-events-header">
                {events && (
                    <span className="card-meta">
                        {events.length} upcoming event{events.length === 1 ? '' : 's'}
                    </span>
                )}
                <Link className="btn btn-gold" to={createEventPath}>Add event</Link>
            </div>

            {error && <p className="error">{error}</p>}
            {actionError && <p className="error">{actionError}</p>}

            {events && events.length === 0 && (
                <p className="empty">No upcoming events here yet. Add the first one!</p>
            )}

            {events && events.map((event) => (
                <EventCard
                    key={event.id}
                    event={event}
                    busy={busyId === event.id}
                    onJoin={(target) => changeEvent(target, 'join', 'POST')}
                    onLeave={(target) => changeEvent(target, 'join', 'DELETE')}
                    onConfirm={(target) => changeEvent(target, 'attendance', 'PUT')}
                />
            ))}
        </main>
    );
}
