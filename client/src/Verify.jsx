import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, getToken, setToken, clearToken } from './api.js';

export default function Verify() {
    const navigate = useNavigate();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    // You have to be logged in before you can verify your email.
    if (!getToken()) {
        return <Navigate to="/login" replace />;
    }

    // The server sends back a new token that marks you as verified.
    async function handleVerify(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        try {
            const data = await api('/api/auth/verify', { method: 'POST', body: { code } });
            setToken(data.token);
            navigate('/profile');
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleResend() {
        setError('');
        setMessage('');
        try {
            const data = await api('/api/auth/resend', { method: 'POST' });
            setMessage(data.message);
        } catch (err) {
            setError(err.message);
        }
    }

    function handleLogout() {
        clearToken();
        navigate('/login');
    }

    return (
        <form onSubmit={handleVerify}>
            <h1>Verify your UCLA email</h1>
            <p>We emailed you a 6-digit code.</p>
            <input
                placeholder="6-digit code"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
            />
            <button type="submit">Verify</button>
            <button type="button" onClick={handleResend}>Resend code</button>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {message && <p style={{ color: 'green' }}>{message}</p>}
            <p><button type="button" onClick={handleLogout}>Use a different account</button></p>
        </form>
    );
}