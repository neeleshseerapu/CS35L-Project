create table public.location_shares (
    requester text not null,
    addressee text not null,
    status text not null default 'pending' check (status in ('pending', 'accepted')),
    created_at timestamptz not null default now(),
    primary key (requester, addressee),
    constraint location_shares_not_self check (requester <> addressee),
    constraint location_shares_requester_fkey foreign key (requester)
        references public.profiles (username) on update cascade on delete cascade,
    constraint location_shares_addressee_fkey foreign key (addressee)
        references public.profiles (username) on update cascade on delete cascade
);

create unique index location_shares_pair_idx
    on public.location_shares (least(requester, addressee), greatest(requester, addressee));

create table public.user_locations (
    username text primary key,
    latitude double precision not null check (latitude between -90 and 90),
    longitude double precision not null check (longitude between -180 and 180),
    updated_at timestamptz not null default now(),
    constraint user_locations_username_fkey foreign key (username)
        references public.profiles (username) on update cascade on delete cascade
);

alter table public.location_shares enable row level security;
alter table public.user_locations enable row level security;

create or replace function public.end_location_sharing()
returns trigger
language plpgsql
as $$
begin
    delete from public.location_shares
    where (requester = old.requester and addressee = old.addressee)
       or (requester = old.addressee and addressee = old.requester);

    return old;
end;
$$;

create trigger end_location_sharing
after delete on public.friendships
for each row
execute function public.end_location_sharing();
