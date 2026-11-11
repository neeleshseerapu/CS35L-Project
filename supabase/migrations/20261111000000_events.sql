create table public.events (
    id uuid primary key default gen_random_uuid(),
    creator text not null,
    sport text not null,
    skill_level text not null,
    location text not null,
    starts_at timestamptz not null,
    player_limit integer not null check (player_limit >= 2),
    description text not null default '',
    created_at timestamptz not null default now(),
    constraint events_creator_fkey foreign key (creator)
        references public.profiles (username) on update cascade on delete cascade
);

create table public.event_participants (
    event_id uuid not null,
    username text not null,
    joined_at timestamptz not null default now(),
    primary key (event_id, username),
    constraint event_participants_event_id_fkey foreign key (event_id)
        references public.events (id) on delete cascade,
    constraint event_participants_username_fkey foreign key (username)
        references public.profiles (username) on update cascade on delete cascade
);

create index events_starts_at_idx on public.events (starts_at);
create index event_participants_username_idx on public.event_participants (username);

alter table public.events enable row level security;
alter table public.event_participants enable row level security;
