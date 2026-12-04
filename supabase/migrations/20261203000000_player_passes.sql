create table public.player_passes (
    username text not null,
    passed text not null,
    created_at timestamptz not null default now(),
    primary key (username, passed),
    constraint player_passes_not_self check (username <> passed),
    constraint player_passes_username_fkey foreign key (username)
        references public.profiles (username) on update cascade on delete cascade,
    constraint player_passes_passed_fkey foreign key (passed)
        references public.profiles (username) on update cascade on delete cascade
);

alter table public.player_passes enable row level security;
