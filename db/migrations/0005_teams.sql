-- A team is a workspace of its own. Its work hangs on an account row that nobody can sign in to, the way the sample workspace does.
alter table users add column if not exists team_space boolean not null default false;
create table if not exists teams (id uuid primary key references users on delete cascade, name text not null, owner_id uuid not null references users on delete cascade, created_at timestamptz not null default now());
create table if not exists team_members (team_id uuid not null references teams on delete cascade, user_id uuid not null references users on delete cascade, role text not null check (role in ('owner','admin','editor','approver','reviewer')), created_at timestamptz not null default now(), primary key (team_id, user_id));
create index if not exists team_members_user on team_members (user_id);
create table if not exists team_invites (id uuid primary key default gen_random_uuid(), team_id uuid not null references teams on delete cascade, email text not null, role text not null check (role in ('admin','editor','approver','reviewer')), token_hash text not null unique, expires_at timestamptz not null, created_at timestamptz not null default now(), unique (team_id, email));
-- Comments: answers, and the people who are named in them.
alter table email_comments add column if not exists parent uuid references email_comments on delete cascade;
alter table email_comments add column if not exists mentions uuid[] not null default '{}';
-- Every decision about an email, for the exact revision it was made on.
create table if not exists email_reviews (id uuid primary key default gen_random_uuid(), design_id uuid not null references email_designs on delete cascade, rev int not null, user_id uuid references users on delete set null, author text not null, decision text not null check (decision in ('requested','approved','changes')), note text not null default '', created_at timestamptz not null default now());
create index if not exists email_reviews_design on email_reviews (design_id, created_at desc);
-- Who has which section selected. A row is worth nothing after 20 seconds.
create table if not exists email_presence (design_id uuid not null references email_designs on delete cascade, user_id uuid not null references users on delete cascade, name text not null, node text not null default '', at timestamptz not null default now(), primary key (design_id, user_id));
-- What a person should know: mentions, answers, review decisions.
create table if not exists person_notes (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, team_id uuid references teams on delete cascade, design_id uuid references email_designs on delete cascade, body text not null, read_at timestamptz, created_at timestamptz not null default now());
create index if not exists person_notes_user on person_notes (user_id, created_at desc);
