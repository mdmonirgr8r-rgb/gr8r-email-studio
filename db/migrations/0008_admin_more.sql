-- More of the admin area: the role that runs the daily business, a fresh second step before money and staff changes, payments, and what the assistant costs.
alter table admins drop constraint if exists admins_role_check;
alter table admins add constraint admins_role_check check (role in ('super','admin','reviewer','finance','support'));
-- When this person last typed a code. Money and staff changes want it to be recent.
alter table admin_sessions add column if not exists stepped_at timestamptz not null default now();
-- What Stripe reported about plans. The id is the one of the invoice, so the same message counts once.
create table if not exists payments (
  id text primary key, user_id uuid references users on delete set null, email text not null default '', amount int not null, currency text not null default 'usd', state text not null check (state in ('paid','failed','refunded')),
  ref text not null default '', why text not null default '', at timestamptz not null default now()
);
create index if not exists payments_at on payments (at desc);
-- One row for each job of the assistant. It says how much, never what was asked or written.
create table if not exists ai_usage (
  id bigint generated always as identity primary key, user_id uuid references users on delete cascade, kind text not null, provider text not null, model text not null default '', own boolean not null default false,
  tokens int not null default 0, ok boolean not null default true, at timestamptz not null default now()
);
create index if not exists ai_usage_user on ai_usage (user_id, at desc);
create index if not exists ai_usage_at on ai_usage (at desc);
-- A note that only staff can see.
alter table ticket_messages add column if not exists internal boolean not null default false;
