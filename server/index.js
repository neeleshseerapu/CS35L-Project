import 'dotenv/config';                       // loads keys from server/.env into process.env
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
app.use(cors());                              // lets the React app (localhost:5173) call this server
app.use(express.json());                      // lets us read JSON from req.body

const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false } }
);

// SIGNUP: create the user's profile in supabase and send them a confirmation email
app.post('/api/auth/signup', async (req, res) => {
    const { name, password } = req.body;
    let { username, email } = req.body;

    username = username?.trim().toLowerCase();
    email = email?.trim().toLowerCase();

    if (!name || !username || !email || !password) {
        return res.status(400).json({ error: 'Please fill out all fields.' });
    }

    // Regex!
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        return res.status(400).json({ error: 'Username must be 3-20 letters, numbers, or underscores.' });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email.' });
    }

    if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const { error: userError } = await supabaseAdmin
        .from('users')
        .insert({ username, email, password_hash });

    if (userError) {
        if (userError.code === '23505') { // duplicates
            return res.status(409).json({ error: 'That username or email is already taken.' });
        }
        return res.status(500).json({ error: 'Could not create account.' });
    }

    const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert({ username, name });

    if (profileError) {
        await supabaseAdmin.from('users').delete().eq('username', username); // ensuring that an error will not create a user without a profile
        return res.status(500).json({ error: 'Could not create profile.' });
    }

    const token = jwt.sign({ username }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.status(200).json({ token, username });

});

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


// UPDATE PROFILE
