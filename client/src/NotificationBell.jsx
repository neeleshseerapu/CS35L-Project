import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from './api.js';

const REFRESH_MS = 10000;
const MAX_BADGE = 99;
const PAGE_FOR_TYPE = { message: '/messages', friend_request: '/friends' };

const formatTime = (value) =>
    new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function NotificationBell() {
    const location = useLocation();
    const [unreadCount, setUnreadCount] = useState(0);
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState(null);
    const [error, setError] = useState('');
    const [version, setVersion] = useState(0);
    const bellRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        api('/api/notifications/unread-count')
            .then((data) => {
                if (!cancelled) setUnreadCount(data.unreadCount);
            })
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [version, location.pathname]);

    useEffect(() => {
        const timer = setInterval(() => setVersion((current) => current + 1), REFRESH_MS);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!open) return;

        function handlePointerDown(e) {
            if (!bellRef.current.contains(e.target)) setOpen(false);
        }

        function handleKeyDown(e) {
            if (e.key === 'Escape') setOpen(false);
        }

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    async function openPanel() {
        setOpen(true);
        setNotifications(null);
        setError('');

        try {
            const loaded = await api('/api/notifications');
            setNotifications(loaded);

            if (loaded.some((notification) => !notification.read)) {
                await api('/api/notifications/read', {
                    method: 'POST',
                    body: { through: loaded[0].createdAt },
                });
                setVersion((current) => current + 1);
            }
        } catch (err) {
            setError(err.message);
        }
    }

    const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications';

    return (
        <div className="bell" ref={bellRef}>
            <button
                type="button"
                className="bell-button"
                aria-label={label}
                aria-expanded={open}
                onClick={() => (open ? setOpen(false) : openPanel())}
            >
                <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                {unreadCount > 0 && (
                    <span className="bell-count">
                        {unreadCount > MAX_BADGE ? `${MAX_BADGE}+` : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <section className="notification-panel" aria-label="Notifications">
                    <header className="notification-panel-header">
                        <span className="card-title">Notifications</span>
                        <Link className="back-link" to="/settings" onClick={() => setOpen(false)}>
                            Settings
                        </Link>
                    </header>

                    {error && <p className="error">{error}</p>}
                    {!notifications && !error && <p className="empty">Loading...</p>}
                    {notifications && notifications.length === 0 && (
                        <p className="empty">No notifications yet.</p>
                    )}

                    {notifications && notifications.length > 0 && (
                        <ul className="notification-list">
                            {notifications.map((notification) => (
                                <li
                                    className={`notification${notification.read ? '' : ' notification-unread'}`}
                                    key={notification.id}
                                >
                                    <p className="notification-body">
                                        {PAGE_FOR_TYPE[notification.type] ? (
                                            <Link to={PAGE_FOR_TYPE[notification.type]} onClick={() => setOpen(false)}>
                                                {notification.body}
                                            </Link>
                                        ) : (
                                            notification.body
                                        )}
                                    </p>
                                    <span className="notification-time">
                                        {!notification.read && <span className="tag tag-unread">New</span>}
                                        {formatTime(notification.createdAt)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}
        </div>
    );
}
