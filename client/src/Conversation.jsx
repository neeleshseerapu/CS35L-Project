import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from './api.js';

const REFRESH_MS = 5000;
const MAX_LENGTH = 2000;

const formatTime = (value) =>
    new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function Conversation() {
    const { username } = useParams();
    const [loaded, setLoaded] = useState(null);
    const [error, setError] = useState('');
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState('');
    const [version, setVersion] = useState(0);
    const listRef = useRef(null);

    // Hides the previous conversation while the new one is loading.
    const thread = loaded && loaded.username === username ? loaded : null;
    const messageCount = thread ? thread.messages.length : 0;

    useEffect(() => {
        let cancelled = false;

        api(`/api/messages/${encodeURIComponent(username)}`)
            .then((data) => {
                if (cancelled) return;
                setLoaded({ ...data, username });
                setError('');
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err.message);
            });

        return () => {
            cancelled = true;
        };
    }, [username, version]);

    // Checks for new messages every 5 seconds by bumping the version.
    useEffect(() => {
        const timer = setInterval(() => setVersion((current) => current + 1), REFRESH_MS);
        return () => clearInterval(timer);
    }, []);

    // Scrolls down to the newest message.
    useEffect(() => {
        const list = listRef.current;
        if (list) list.scrollTop = list.scrollHeight;
    }, [messageCount]);

    async function handleSubmit(e) {
        e.preventDefault();
        const body = draft.trim();
        if (!body) return;

        setSending(true);
        try {
            await api(`/api/messages/${encodeURIComponent(username)}`, { method: 'POST', body: { body } });
            setDraft('');
            setSendError('');
            setVersion((current) => current + 1);
        } catch (err) {
            setSendError(err.message);
        }
        setSending(false);
    }

    return (
        <main className="page">
            <Link className="back-link" to="/messages">← Back to Messages</Link>

            {error && <p className="error">{error}</p>}

            {thread && (
                <>
                    <h1>{thread.player.name}</h1>
                    <p className="card-meta">
                        <Link className="back-link" to={`/players/${encodeURIComponent(thread.player.username)}`}>
                            View profile
                        </Link>
                    </p>

                    <div className="thread" ref={listRef}>
                        {thread.messages.length === 0 ? (
                            <p className="empty">
                                No messages yet.{thread.canMessage && ` Say hello to ${thread.player.name}.`}
                            </p>
                        ) : (
                            thread.messages.map((message) => (
                                <div
                                    className={`message ${message.mine ? 'message-mine' : 'message-theirs'}`}
                                    key={message.id}
                                >
                                    <p className="message-body">{message.body}</p>
                                    <span className="message-time">{formatTime(message.createdAt)}</span>
                                </div>
                            ))
                        )}
                    </div>

                    {thread.canMessage ? (
                        <form className="message-form" onSubmit={handleSubmit}>
                            <input
                                type="text"
                                aria-label="Message"
                                placeholder={`Message ${thread.player.name}`}
                                value={draft}
                                maxLength={MAX_LENGTH}
                                onChange={(e) => setDraft(e.target.value)}
                            />
                            <button type="submit" className="btn" disabled={sending || !draft.trim()}>
                                Send
                            </button>
                        </form>
                    ) : (
                        <p className="empty">
                            You can only message friends. Add {thread.player.name} as a friend from their profile
                            to send a message.
                        </p>
                    )}

                    {sendError && <p className="error">{sendError}</p>}
                </>
            )}
        </main>
    );
}
