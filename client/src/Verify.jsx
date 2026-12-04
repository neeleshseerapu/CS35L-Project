import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, getToken, setToken, clearToken } from './api.js';

export default function Verify() {
    const navigate = useNavigate();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    // must be logged in to verify
    if (!getToken()) {
        return <Navigate to="/login" replace />;
    }

    // server sends back a new token marked as verified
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