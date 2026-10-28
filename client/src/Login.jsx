import { useState } from 'react';

const API = 'http://localhost:3001';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [token, setToken] = useState(null);
    const [userEmail, setUserEmail] = useState(null);

    async function handleLogin(e) {
        e.preventDefault();               // stop the form from reloading the page
        setError('');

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
            setUserEmail(data.email);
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
                <p>Logged in as {userEmail}</p>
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
        </form>
    );
}