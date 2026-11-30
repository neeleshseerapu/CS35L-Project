import { createClient } from '@supabase/supabase-js';

export const SPORTS = ['Basketball', 'Soccer', 'Tennis', 'Volleyball', 'Football'];
export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const LOCATIONS = [
    'John Wooden Center',
    'Student Activities Center',
    'Pauley Pavilion',
    'Intramural Field',
    'Drake Stadium',
    'Spaulding Field',
    'Wallis Annenberg Stadium',
    'Los Angeles Tennis Center',
    'Sunset Canyon Recreation Center',
    'Hitch Basketball Courts'
];

export default createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false } }
);
