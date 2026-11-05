import { useState } from 'react';

const API = 'http://localhost:3001';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [token, setToken] = useState(null);

    async function handleLogin(e) {
        e.preventDefault();               // stop the form from reloading the page
        setError('');
        setMessage('');

        try {
            const res = await fetch(`${API}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();

            if (res.status !== 200) {
                setError(data.error);         // wrong password: show error, stay on the page
                return;
            }

            setToken(data.token);
            setPassword('');
        } catch {
            setError('Could not reach the server. Is it running?');
        }
    }

    async function handleLogout(e) {
        e.preventDefault();               // stop the form from reloading the page
        setError('');
        setMessage('');

        try {
            const res = await fetch(`${API}/api/auth/logout`, {
                method: 'POST',
                headers: { 'Access_Token': `${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const data = await res.json();

            if (res.status !== 200) {
                setError(data.error);         // wrong password: show error, stay on the page
                return;
            }

            setMessage(data.message);
            setToken('');
            setEmail('');
            setPassword('');
        } catch {
            setError('Could not reach the server. Is it running?');
        }
    }

    // Logged in: show a simple welcome screen
    if (token) {
        return (
            <div>
                <h1>Welcome!</h1>
                <p>Logged in as {email}</p>
                <button
                    onClick={handleLogout}
                    style={{
                        position: 'fixed',
                        bottom: '20px',
                        right: '20px',
                        zIndex: 1000,
                        padding: '10px 20px',
                        borderRadius: '5px',
                        backgroundColor: '#007BFF',
                        color: 'white',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    Log out
                </button>
                {error && <p style={{ color: 'red' }}>{error}</p>}
            </div>
        );
    }

    // Logged out: show the login form
    return (
        <form onSubmit={handleLogin}>
            <h1>Log in</h1>
            <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />
            <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit">Log in</button>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {message && <p style={{ color: 'green' }}>{message}</p>}
        </form>
    );
}