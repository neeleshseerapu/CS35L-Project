-- Preserve canceled events and their participant history.
alter table public.events
    add column if not exists is_cancelled boolean not null default false;

-- Prevent new participants from joining canceled events.
create or replace function public.prevent_cancelled_event_join()
returns trigger
language plpgsql
as $$
declare
    cancelled boolean;
begin
    select is_cancelled into cancelled
    from public.events
    where id = new.event_id
    for update;

    if cancelled then
        raise exception 'This event has been canceled.';
    end if;

    return new;
end;
$$;

create trigger prevent_cancelled_event_join
before insert on public.event_participants
for each row
execute function public.prevent_cancelled_event_join();