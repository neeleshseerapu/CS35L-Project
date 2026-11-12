create table public.messages (
    id uuid primary key default gen_random_uuid(),
    sender text not null,
    recipient text not null,
    body text not null check (char_length(body) between 1 and 2000),
    created_at timestamptz not null default now(),
    read_at timestamptz,
    constraint messages_not_to_self check (sender <> recipient),
    constraint messages_sender_fkey foreign key (sender)
        references public.profiles (username) on update cascade on delete cascade,
    constraint messages_recipient_fkey foreign key (recipient)
        references public.profiles (username) on update cascade on delete cascade
);

create index messages_sender_recipient_idx on public.messages (sender, recipient, created_at);
create index messages_recipient_sender_idx on public.messages (recipient, sender, created_at);

alter table public.messages enable row level security;
