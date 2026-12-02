import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function Settings() {
    const [settings, setSettings] = useState(null);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        let cancelled = false;

        api('/api/notifications/settings')
            .then((data) => {
                if (cancelled) return;
                setSettings(data);
                setError('');
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err.message);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    async function handleToggle(e) {
        const eventNotifications = e.target.checked;

        setSaving(true);
        setSaved(false);
        try {
            const updated = await api('/api/notifications/settings', {
                method: 'PUT',
                body: { eventNotifications },
            });
            setSettings(updated);
            setError('');
            setSaved(true);
        } catch (err) {
            setError(err.message);
        }
        setSaving(false);
    }

    return (
        <main className="page">
            <h1>Settings</h1>
            <h2>Notifications</h2>

            {error && <p className="error">{error}</p>}

            {settings && (
                <>
                    <label className="setting">
                        <input
                            type="checkbox"
                            checked={settings.eventNotifications}
                            disabled={saving}
                            onChange={handleToggle}
                        />
                        Event notifications
                    </label>
                    <p className="hint">
                        Get notified when someone joins or leaves an event you host, and when an
                        event you joined is edited or canceled. New messages and friend requests
                        always notify you.
                    </p>
                    {saved && (
                        <p className="hint" role="status">
                            Saved. Event notifications are {settings.eventNotifications ? 'on' : 'off'}.
                        </p>
                    )}
                </>
            )}
        </main>
    );
}
