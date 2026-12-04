import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';

const REFRESH_MS = 5000;

const formatTime = (value) =>
    new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function Messages() {
    const [conversations, setConversations] = useState(null);
    const [error, setError] = useState('');
    const [version, setVersion] = useState(0);

    useEffect(() => {
        let cancelled = false;

        api('/api/messages')
            .then((data) => {
                if (cancelled) return;
                setConversations(data);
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

    // Checks for new messages every 5 seconds by bumping the version.
    useEffect(() => {
        const timer = setInterval(() => setVersion((current) => current + 1), REFRESH_MS);
        return () => clearInterval(timer);
    }, []);

    return (
        <main className="page">
            <h1>Messages</h1>

            {error && <p className="error">{error}</p>}

            {conversations && conversations.length === 0 && (
                <p className="empty">
                    No conversations yet. <Link to="/friends">Message one of your friends.</Link>
                </p>
            )}

            {conversations && conversations.length > 0 && (
                <ul className="card-list">
                    {conversations.map((conversation) => {
                        const unread = conversation.unreadCount > 0;

                        return (
                            <li key={conversation.username}>
                                <Link
                                    className={`card card-link conversation${unread ? ' conversation-unread' : ''}`}
                                    to={`/messages/${encodeURIComponent(conversation.username)}`}
                                >
                                    <span className="conversation-header">
                                        <span className="card-title">{conversation.name}</span>
                                        {unread && (
                                            <span className="tag tag-unread">
                                                {conversation.unreadCount} unread
                                            </span>
                                        )}
                                        <span className="conversation-time">
                                            {formatTime(conversation.lastMessage.createdAt)}
                                        </span>
                                    </span>
                                    <span className="conversation-preview">
                                        {conversation.lastMessage.mine && 'You: '}
                                        {conversation.lastMessage.body}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </main>
    );
}
