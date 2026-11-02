import 'dotenv/config';                       // loads keys from server/.env into process.env
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';

const app = express();
app.use(cors());                              // lets the React app (localhost:5173) call this server
app.use(express.json());                      // lets us read JSON from req.body

const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false } }
);

// LOGIN: check email + password with Supabase
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Please enter your email and password.' });
    }

    // New client per request so one user's login never mixes with another's
    const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_PUBLISHABLE_KEY,
        { auth: { persistSession: false } }
    );

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
        return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    res.status(200).json({ token: data.session.access_token, email: data.user.email });
});

// LOGOUT: sign out of current session
app.post('/api/auth/logout', async (req, res) => {
    const { email } = req.body;
    const access_token = req.headers.access_token;

    const { error } = await supabaseAdmin.auth.admin.signOut(access_token, 'local');

    if (error) {
        return res.status(500).json({ error: 'Unable to sign out.' });
    }

    res.status(200).json({ message: `Signed out of ${email}` });
});

app.listen(3001, () => console.log('Server running on http://localhost:3001'));