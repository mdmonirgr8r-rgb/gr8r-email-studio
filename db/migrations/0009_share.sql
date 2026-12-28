-- Sharing. A link lets people look, or comment after they signed in. Only somebody who was invited by email can edit.
create table if not exists email_shares (design_id uuid primary key references email_designs on delete cascade, mode text not null default 'view' check (mode in ('view','comment')), pass text, ends_at timestamptz, copy boolean not null default false, updated_at timestamptz not null default now());
-- Links from before could be commented on, and they stay that way.
insert into email_shares (design_id, mode) select id, 'comment' from email_designs where share_token is not null on conflict do nothing;
create table if not exists email_people (id uuid primary key default gen_random_uuid(), design_id uuid not null references email_designs on delete cascade, email text not null, user_id uuid references users on delete cascade, role text not null check (role in ('view','comment','edit')), token_hash text unique, invited_by uuid references users on delete set null, created_at timestamptz not null default now(), joined_at timestamptz, unique (design_id, email));
create index if not exists email_people_user on email_people (user_id);
create index if not exists email_people_email on email_people (email);
-- Somebody who came to an email without the right to open or change it, and asks for it.
create table if not exists email_asks (id uuid primary key default gen_random_uuid(), design_id uuid not null references email_designs on delete cascade, user_id uuid not null references users on delete cascade, role text not null check (role in ('view','comment','edit')), note text not null default '', created_at timestamptz not null default now(), unique (design_id, user_id));
