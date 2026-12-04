import { Outlet } from 'react-router-dom';
import './Auth.css';

// shared frame around the login, signup and verify pages
export default function AuthLayout() {
    return (
        <div className="auth">
            <div className="auth-brand">
                <span className="brand-mark" aria-hidden="true" />
                Bruin Sports
            </div>
            <p className="auth-tagline">Find your next game at UCLA.</p>
            <div className="auth-card">
                <Outlet />
            </div>
        </div>
    );
}
