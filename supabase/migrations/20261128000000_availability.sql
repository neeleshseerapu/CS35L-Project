-- User Story 7: weekly availability, one row per checked 2-hour block.
-- slot = start hour on a 24-hour clock ('18' = 6-8pm).
create table public.availability (
  username text not null,
  day text not null check (day in ('mon','tue','wed','thu','fri','sat','sun')),
  slot text not null check (slot in ('08','10','12','14','16','18','20')),
  primary key (username, day, slot),
  constraint availability_username_fkey foreign key (username)
    references public.profiles (username) on update cascade on delete cascade
);
alter table public.availability enable row level security;
