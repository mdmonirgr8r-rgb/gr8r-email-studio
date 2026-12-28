-- People apply to sell, every template and every creator has a page of its own, and a sale can be paid, given back and paid out.
alter table creators add column if not exists slug text;
alter table creators add column if not exists picture text not null default '';
alter table creators add column if not exists work text not null default '';
alter table creators add column if not exists answer text not null default '';
alter table creators add column if not exists applied_at timestamptz;
-- A share that staff agreed with one person, until a day.
alter table creators add column if not exists share real check (share between 0.5 and 1);
alter table creators add column if not exists share_until timestamptz;
alter table creators add column if not exists stripe_account text;
alter table creators add column if not exists stripe_ok boolean not null default false;
alter table creators drop constraint if exists creators_state_check;
alter table creators add constraint creators_state_check check (state in ('applied','refused','invited','active','closed'));
create unique index if not exists creators_slug on creators (slug);
create unique index if not exists creators_stripe on creators (stripe_account);
alter table templates add column if not exists slug text;
alter table templates add column if not exists views int not null default 0;
create unique index if not exists templates_slug on templates (slug);
update creators set slug = coalesce(nullif(trim(both '-' from lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))), ''), 'creator') || '-' || left(user_id::text, 4) where slug is null;
update templates set slug = coalesce(nullif(trim(both '-' from lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))), ''), 'template') || '-' || left(id::text, 4) where slug is null and live_version is not null;
-- How close a submission is to something that exists, and what the assistant thought of it. A person decides.
alter table submissions add column if not exists risk int not null default 0;
alter table submissions add column if not exists opinion jsonb;
create table if not exists submission_notes (id uuid primary key default gen_random_uuid(), submission_id uuid not null references submissions on delete cascade, user_id uuid references users on delete set null, staff boolean not null, body text not null, created_at timestamptz not null default now());
create index if not exists submission_notes_of on submission_notes (submission_id, created_at);
-- An order that the bank of the buyer disputes is not paid out.
alter table orders add column if not exists held boolean not null default false;
create index if not exists orders_user on orders (user_id, created_at desc);
create table if not exists refund_asks (id uuid primary key default gen_random_uuid(), order_id uuid not null unique references orders on delete cascade, user_id uuid references users on delete set null, reason text not null, state text not null default 'open' check (state in ('open','given','declined')), answer text not null default '', created_at timestamptz not null default now(), decided_at timestamptz);
alter table payouts add column if not exists ref text;
