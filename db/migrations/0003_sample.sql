-- A sample workspace is an account of its own that belongs to a real one. Nobody can sign in to it. Deleting its row removes everything in it.
alter table users add column if not exists sample_of uuid references users on delete cascade;
create unique index if not exists users_sample_of on users (sample_of) where sample_of is not null;
-- Contacts, a report and earnings, made up and only for looking around.
create table if not exists sample_data (user_id uuid primary key references users on delete cascade, data jsonb not null);
