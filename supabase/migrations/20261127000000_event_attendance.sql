alter table public.event_participants
    add column if not exists confirmed boolean not null default false;
