create table public.notifications (
    id uuid primary key default gen_random_uuid(),
    recipient text not null,
    type text not null,
    event_id uuid,
    body text not null,
    created_at timestamptz not null default now(),
    read_at timestamptz,
    constraint notifications_recipient_fkey foreign key (recipient)
        references public.profiles (username) on update cascade on delete cascade,
    constraint notifications_event_id_fkey foreign key (event_id)
        references public.events (id) on delete set null
);

create index notifications_recipient_idx on public.notifications (recipient, created_at desc);

alter table public.notifications enable row level security;

alter table public.profiles
    add column if not exists event_notifications boolean not null default true;
