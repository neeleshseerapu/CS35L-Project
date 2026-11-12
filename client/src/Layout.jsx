import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, clearToken, getToken } from './api.js';
import './Pages.css';

export default function Layout() {
    const navigate = useNavigate();
    const [me, setMe] = useState(null);
    const loggedIn = Boolean(getToken());

    useEffect(() => {
        if (!loggedIn) return;

        let cancelled = false;

        api('/api/players/me')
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

    if (!loggedIn) {
        return <Navigate to="/login" replace />;
    }

    return (
        <>
            <nav className="nav">
                <div className="nav-links">
                    <NavLink to="/home">Home</NavLink>
                    <NavLink to="/players">Find Players</NavLink>
                    <NavLink to="/events">Events</NavLink>
                    <NavLink to="/messages">Messages</NavLink>
                    <NavLink to="/profile">Profile</NavLink>
                </div>
                <div className="nav-user">
                    {me && <span>{me.name}</span>}
                    <button className="btn btn-secondary" onClick={handleLogout}>Log out</button>
                </div>
            </nav>
            <Outlet />
        </>
    );
}
