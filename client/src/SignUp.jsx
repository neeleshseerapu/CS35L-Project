import { useState } from 'react';
const API = 'http://localhost:3001';

export default function SignUp() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [step, setStep] = useState('form');

    async function handleSignUp(e) {
        e.preventDefault();
        setError('');

        try {
            const res = await fetch(`${API}/api/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password }),
            });

            const data = await res.json();

            if (res.status !== 200) {
                setError(data.error);
                return;
            }

            setStep('sent');
        }
        catch {
            setError('Could not reach the server.');
        }
    }

    if (step === 'sent') {
        return (
            <div>
                <h1>Check your email</h1>
                <p>We sent a confirmation link to {email}. Click it to finish creating your account.</p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSignUp}>
            <h1>Create an account</h1>
            <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="submit">Create an account</button>
            {error && <p style={{ color: 'red' }}>{error}</p>}
        </form>
    );
}