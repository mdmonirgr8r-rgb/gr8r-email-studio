-- What a person told us when they started: role, team size, company, what they send and from where. Every answer can be left out. One new column, and no row changes.
alter table users add column if not exists about jsonb not null default '{}'::jsonb;
