import { createClient } from '@supabase/supabase-js';

// allowed values, also listed in client/src/api.js so change both together
export const SPORTS = ['Badminton', 'Basketball', 'Climbing', 'Cornhole', 'Football',
    'Futsal', 'Kickball', 'Racquetball', 'Running', 'Sand Volleyball', 'Soccer', 'Softball',
    'Spikeball', 'Squash', 'Swimming', 'Table Tennis', 'Tennis', 'Ultimate Frisbee', 'Volleyball',
    'Dodgeball', 'Martial Arts', 'Pickleball', 'Rugby', 'Lacrosse'];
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

// the one database connection every router shares
export default createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false } }
);
