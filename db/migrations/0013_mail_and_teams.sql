-- Emails that a person does not want. What they need to know anyway, such as codes and receipts, does not ask here.
alter table users add column if not exists mail_off text[] not null default '{}';
-- A team can have a plan of its own, paid for each person. Teams from before keep working on the Pro of their owner.
alter table teams add column if not exists own_plan boolean not null default false;
alter table teams add column if not exists paid boolean not null default false;
alter table teams add column if not exists paid_until timestamptz;
alter table teams add column if not exists stripe_customer text;
alter table teams add column if not exists stripe_sub text;
alter table teams add column if not exists seats int not null default 0;
create unique index if not exists teams_stripe_sub on teams (stripe_sub) where stripe_sub is not null;
-- More emails or more jobs of the assistant, bought once. They count for the calendar month in which they were paid.
create table if not exists packs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  buyer uuid references users(id) on delete set null,
  kind text not null check (kind in ('mail', 'jobs')),
  amount int not null check (amount > 0),
  cents int not null,
  state text not null default 'open' check (state in ('open', 'paid', 'refunded')),
  ref text not null default '',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists packs_user on packs (user_id, paid_at) where state = 'paid';
