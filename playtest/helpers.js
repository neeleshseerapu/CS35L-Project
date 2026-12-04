/* [GenAI Use] Prompt: "can you generate a helper file for playwright that creates test users?"
   [GenAI Use] Prompt: "how about we just make our test user email verified when he is created?"
   [GenAI Use] Prompt: "wouldn't we want to check if the pages are deleted correctly in the supabase? can you check?"
   [GenAI Use] LLM Response Start */
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';
import { expect } from '@playwright/test';

dotenv.config({ path: fileURLToPath(new URL('../server/.env', import.meta.url)) });

export const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
});

export const PASSWORD = 'TestPass123!';

// Creates a verified user with a complete profile and one sport, ready to log in
export async function createUser(label, sport = 'Basketball', skill = 'Intermediate') {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const username = `e2e_${id}`;
    const name = `E2E ${label} ${id}`;

    const password_hash = await bcrypt.hash(PASSWORD, 10);

    const { error: userError } = await supabase
        .from('users')
        .insert({ username, email: `${username}@ucla.edu`, password_hash, email_verified: true });
    if (userError) throw new Error(`Could not create user: ${userError.message}`);

    const { error: profileError } = await supabase
        .from('profiles')
        .insert({ username, name, is_complete: true });
    if (profileError) throw new Error(`Could not create profile: ${profileError.message}`);

    const { error: sportError } = await supabase
        .from('profile_sports')
        .insert({ username, sport, skill });
    if (sportError) throw new Error(`Could not add sport: ${sportError.message}`);

    return { username, name };
}

// Every table and column that points at a user, so cleanup can be checked
const USER_COLUMNS = [
    ['users', 'username'],
    ['profiles', 'username'],
    ['profile_sports', 'username'],
    ['availability', 'username'],
    ['events', 'creator'],
    ['event_participants', 'username'],
    ['messages', 'sender'],
    ['messages', 'recipient'],
    ['friendships', 'requester'],
    ['friendships', 'addressee'],
    ['location_shares', 'requester'],
    ['location_shares', 'addressee'],
    ['user_locations', 'username'],
    ['notifications', 'recipient'],
];

// Deletes the users, then checks nothing they created was left behind
export async function deleteUsers(users) {
    if (users.length === 0) return;
    const usernames = users.map((user) => user.username);

    const { error } = await supabase.from('users').delete().in('username', usernames);
    if (error) throw new Error(`Could not delete test users: ${error.message}`);

    for (const [table, column] of USER_COLUMNS) {
        const { count, error: countError } = await supabase
            .from(table)
            .select('*', { count: 'exact', head: true })
            .in(column, usernames);
        if (countError) throw new Error(`Could not check ${table}: ${countError.message}`);
        expect(count, `${table}.${column} still has test rows after cleanup`).toBe(0);
    }
}

// Logs in through the real login page and waits for the home page
export async function logIn(page, user) {
    await page.goto('/login');
    await page.getByPlaceholder('Username or email').fill(user.username);
    await page.getByPlaceholder('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/home$/);
}
/* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: The functions here were used in my other tests and they work as expected. */
