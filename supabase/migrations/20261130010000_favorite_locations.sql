-- Store each player's favorite recreational locations.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS favorite_locations
TEXT[] NOT NULL DEFAULT '{}';