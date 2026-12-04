-- one row per friend request or friendship.
-- 'pending' = sent but not answered, 'accepted' = friends.
-- Declining or removing deletes the row.

-- [GenAI Use] Prompt: create a Supabase migration for a
-- friendships table that stores friend requests between two profiles
-- [GenAI Use] LLM Response Start
create table public.friendships (
  requester text not null,
  addressee text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  constraint friendships_not_self check (requester <> addressee),
  constraint friendships_requester_fkey foreign key (requester)
    references public.profiles (username) on update cascade on delete cascade,
  constraint friendships_addressee_fkey foreign key (addressee)
    references public.profiles (username) on update cascade on delete cascade
);

-- Only one row per PAIR, whichever direction it was sent in
create unique index friendships_pair_idx
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

alter table public.friendships enable row level security;

-- [GenAI Use] LLM Response End
-- [GenAI Use] Reflection: I read through the table and believe it is correct
-- and what I need. The unique index treats A to B and B to A as one pair, so
-- duplicate requests can't happen, and the check stops self-friending. I kept
-- these rules in the database so the server can't break them by accident.