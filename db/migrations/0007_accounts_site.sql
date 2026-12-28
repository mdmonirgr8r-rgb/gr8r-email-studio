-- Sign in without a password, messages to support, and the texts of the public website. Passwords that exist keep working.
alter table users alter column pass drop not null;
alter table users add column if not exists google_sub text;
alter table users add column if not exists consented_at timestamptz;
alter table users add column if not exists consent_version text not null default '';
alter table users add column if not exists last_login_at timestamptz;
alter table users add column if not exists avatar text;
alter table users add column if not exists notify jsonb not null default '{}';
create unique index if not exists users_google on users (google_sub) where google_sub is not null;
-- A code and a link for one address. Only hashes are kept. A row works once, for ten minutes, and closes after five wrong tries.
create table if not exists signin_codes (id uuid primary key default gen_random_uuid(), purpose text not null default 'enter' check (purpose in ('enter','address','confirm')), email text not null, user_id uuid references users on delete cascade, code_hash text not null, link_hash text not null unique, tries int not null default 0, next text not null default '', expires_at timestamptz not null, used_at timestamptz, created_at timestamptz not null default now());
create index if not exists signin_codes_email on signin_codes (email, created_at desc);
-- An address that is proven, while its owner still has to give a name and agree to the terms.
create table if not exists signin_firsts (token_hash text primary key, email text not null, name text not null default '', google_sub text, next text not null default '', expires_at timestamptz not null);
-- Limits that hold on every server at once. The key is a hash, so no address is kept here.
create table if not exists rate_limits (key text primary key, n int not null, reset_at timestamptz not null);
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(), number int generated always as identity (start with 1001) unique, user_id uuid references users on delete set null, email text not null, name text not null, topic text not null default 'other',
  subject text not null, state text not null default 'open' check (state in ('open','waiting','closed')), owner_id uuid references users on delete set null, design_id uuid references email_designs on delete set null, read_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists tickets_user on tickets (user_id, updated_at desc);
create index if not exists tickets_state on tickets (state, updated_at desc);
create table if not exists ticket_messages (id uuid primary key default gen_random_uuid(), ticket_id uuid not null references tickets on delete cascade, staff boolean not null default false, author text not null, author_id uuid references users on delete set null, body text not null, created_at timestamptz not null default now());
create index if not exists ticket_messages_ticket on ticket_messages (ticket_id, created_at);
-- Posts of the blog and entries of the changelog that staff write.
create table if not exists site_posts (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('blog','changelog')), slug text not null, title text not null, summary text not null default '', body text not null default '', author text not null default '', live_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (kind, slug));
