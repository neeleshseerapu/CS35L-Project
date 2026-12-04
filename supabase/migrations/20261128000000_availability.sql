-- User Story 7: weekly availability, one row per checked 2-hour block.
-- slot = start hour on a 24-hour clock ('18' = 6-8pm).

-- [GenAI Use] Prompt: " Context: User Story 7 lets players save weekly 
-- availability in 2-hour blocks from 8am to 10pm.
-- create the new availability table, so I know how to make it. 
-- Criteria: explain each part so I understand it."

-- [GenAI Use] LLM Response Start
create table public.availability (
  username text not null,
  day text not null check (day in ('mon','tue','wed','thu','fri','sat','sun')),
  slot text not null check (slot in ('08','10','12','14','16','18','20')),
  primary key (username, day, slot),
  constraint availability_username_fkey foreign key (username)
    references public.profiles (username) on update cascade on delete cascade
);
alter table public.availability enable row level security;
-- [GenAI Use] LLM Response End
-- [GenAI Use] Reflection: I checked each line against our schema. 
-- The foreign key matches our profiles table, which uses username as its key.
-- The check constraints stop bad days or slots even if the server has a bug. 
-- The primary key stops duplicate boxes. I confirmed our server uses the 
-- service role key, so row level security won't block it. I ran it in the SQL 
-- Editor and saw the table in Table Editor. At first I thought like having 1 
-- hour block is good, but I think considering that it takes time to pickup 
-- games I, having 2 hour block still work. Maybe the things that could be 
-- better if we had more time is like we can do like in 30 mins block or 
-- even like by minutes so people can schedule from like 10:05 -11:05. 

