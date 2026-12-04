import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { api, clearToken, getToken } from './api.js';
import NotificationBell from './NotificationBell.jsx';
import PageBoundary from './PageBoundary.jsx';
import './Pages.css';

// The nav bar and login check shared by every main page.
export default function Layout() {
    const location = useLocation();
    const navigate = useNavigate();
    const [me, setMe] = useState(null);
    const loggedIn = Boolean(getToken());

    useEffect(() => {
        if (!loggedIn) return;

        let cancelled = false;

        api('/api/profile')
            .then((profile) => {
                if (!cancelled) setMe(profile);
            })
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [loggedIn]);

    function handleLogout() {
        clearToken();
        navigate('/login');
    }

    // Lets pages refresh the profile in the nav bar after it's edited.
    async function refreshMe() {
        const profile = await api('/api/profile');
        setMe(profile);
        return profile;
    }

    if (!loggedIn) {
        return <Navigate to="/login" replace />;
    }

    // New users have to finish their profile before using the rest of the app.
    if (me && !me.is_complete && location.pathname !== '/profile') {
        return <Navigate to="/profile" replace />;
    }

    return (
        <>
            <nav className="nav">
                <Link className="brand" to="/home">
                    <span className="brand-mark" aria-hidden="true" />
                    Bruin Sports
                </Link>
                <div className="nav-links">
                    <NavLink to="/home">Home</NavLink>
                    <NavLink to="/players">Find Players</NavLink>
                    <NavLink to="/events">Events</NavLink>
                    <NavLink to="/map">Map</NavLink>
                    <NavLink to="/messages">Messages</NavLink>
                    <NavLink to="/friends">Friends</NavLink>
                    <NavLink to="/profile">Profile</NavLink>
                    <NavLink to="/settings">Settings</NavLink>
                </div>
                <div className="nav-user">
                    {me && <span>{me.name}</span>}
                    <NotificationBell />
                    <button className="btn btn-secondary" onClick={handleLogout}>Log out</button>
                </div>
            </nav>
            <PageBoundary resetKey={location.pathname}>
                <Outlet context={{ refreshMe }} />
            </PageBoundary>
        </>
    );
}