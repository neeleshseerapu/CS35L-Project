import { useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
const API = 'http://localhost:3001';


export default function SignUp() {
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [username, setUsername] = useState('');

    async function handleSignUp(e) {
        e.preventDefault();
        setError('');

        try {
            const res = await fetch(`${API}/api/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, username, email, password }),
            });

            const data = await res.json();

            if (res.status !== 200) {
                setError(data.error);
                return;
            }
            
            localStorage.setItem('token', data.token);
            navigate('/profile');
        }
        catch {
            setError('Could not reach the server.');
        }
    }

    return (
        <form onSubmit={handleSignUp}>
            <h1>Create an account</h1>
            <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
            <input type="email" placeholder="UCLA email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="submit">Create an account</button>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            <p>Have an account already? <Link to="/login">Login</Link></p>
        </form>
    );
}