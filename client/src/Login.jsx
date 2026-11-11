import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const API = 'http://localhost:3001';

export default function Login() {
    const navigate = useNavigate();
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    async function handleLogin(e) {
        e.preventDefault();               // stop the form from reloading the page
        setError('');

        try {
            const res = await fetch(`${API}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ login, password }),
            });
            const data = await res.json();

            if (res.status !== 200) {
                setError(data.error);         // wrong password: show error, stay on the page
                return;
            }

            localStorage.setItem('token', data.token);
            navigate('/profile');
        } catch {
            setError('Could not reach the server. Is it running?');
        }
    }

    function handleLogout() {
        localStorage.removeItem('token');
        navigate('/login');
    }

    return (
        <form onSubmit={handleLogin}>
            <h1>Log in</h1>
            <input
                placeholder="Username or email"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
            />
            <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit">Log in</button>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            <p>No account? <Link to="/signup">Sign up</Link></p>
        </form>
    );
}