import { createClient } from '@supabase/supabase-js';

export const SPORTS = ['Basketball', 'Soccer', 'Tennis', 'Volleyball', 'Football'];
export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export default createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false } }
);
