import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import EventCard from './EventCard.jsx';

export default function Home() {
    const navigate = useNavigate();
    const [events, setEvents] = useState(null);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState(null);
    const [actionError, setActionError] = useState('');
    const [version, setVersion] = useState(0);

    // Loads the events you're hosting or have joined, and reloads them when the version changes.
    useEffect(() => {
        let cancelled = false;

        api('/api/events/mine')
            .then((data) => {
                if (cancelled) return;
                setEvents(data);
                setError('');
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err.message);
            });

        return () => {
            cancelled = true;
        };
    }, [version]);

    async function handleLeave(event) {
        setBusyId(event.id);
        try {
            await api(`/api/events/${event.id}/join`, { method: 'DELETE' });
            setActionError('');
        } catch (err) {
            setActionError(err.message);
        }
        setVersion((current) => current + 1);
        setBusyId(null);
    }

    async function handleConfirm(event) {
        setBusyId(event.id);
        try {
            await api(`/api/events/${event.id}/attendance`, { method: 'PUT' });
            setActionError('');
        } catch (err) {
            setActionError(err.message);
        }
        setVersion((current) => current + 1);
        setBusyId(null);
    }

    // The edit form lives on the Events page, so we send the event over there.
    function handleEdit(event) {
        navigate('/events', { state: { editEvent: event } });
    }

    async function handleCancel(event) {
        const confirmed = window.confirm(
            'Are you sure you want to cancel this event? This cannot be undone.'
        );
        if (!confirmed) return;

        setBusyId(event.id);
        try {
            await api(`/api/events/${event.id}/cancel`, { method: 'PATCH' });
            setActionError('');
        } catch (err) {
            setActionError(err.message);
        }
        setVersion((current) => current + 1);
        setBusyId(null);
    }

    return (
        <main className="page">
            <h1>Home</h1>
            <h2>My events</h2>

            {error && <p className="error">{error}</p>}
            {actionError && <p className="error">{actionError}</p>}

            {events && events.length === 0 && (
                <p className="empty">
                    You have no upcoming events. <Link to="/events">Find one to join.</Link>
                </p>
            )}

            {events && events.map((event) => (
                <EventCard
                    key={event.id}
                    event={event}
                    busy={busyId === event.id}
                    onLeave={handleLeave}
                    onConfirm={handleConfirm}
                    onEdit={handleEdit}
                    onCancel={handleCancel}
                    showParticipants
                />
            ))}
        </main>
    );
}
