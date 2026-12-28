-- Our own audience: people with the source and the date of their consent, and sending without another platform.
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, email text not null, first_name text not null default '', last_name text not null default '', company text not null default '', data jsonb not null default '{}', tags text[] not null default '{}',
  status text not null default 'active' check (status in ('active','waiting','left','bounced','complained')), source text not null check (source in ('import','form','hand')), source_note text not null default '', consent_at timestamptz not null default now(), form_id uuid, confirm_hash text unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (user_id, email)
);
create index if not exists contacts_list on contacts (user_id, status, created_at desc);
create index if not exists contacts_tags on contacts using gin (tags);
-- Never written to again, also after the contact itself was deleted. Only a hash of the address is kept.
create table if not exists contact_blocks (user_id uuid not null references users on delete cascade, hash text not null, reason text not null check (reason in ('left','bounced','complained','hand')), created_at timestamptz not null default now(), primary key (user_id, hash));
create table if not exists segments (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, rules jsonb not null, created_at timestamptz not null default now());
create index if not exists segments_user on segments (user_id);
create table if not exists signup_forms (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, token text not null unique, name text not null, data jsonb not null default '{}', live boolean not null default false, created_at timestamptz not null default now());
create index if not exists signup_forms_user on signup_forms (user_id);
-- A domain that a workspace sends from. The proof is a record of its own, so nobody can use the domain of somebody else.
create table if not exists send_domains (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, remote_id text, proof text not null, records jsonb not null default '[]', message text not null default '', checked_at timestamptz, verified_at timestamptz, created_at timestamptz not null default now(), unique (user_id, name));
create unique index if not exists send_domains_one on send_domains (name) where verified_at is not null;
-- How much a workspace may send in a day. It grows with good results and stops with bad ones.
create table if not exists send_state (user_id uuid primary key references users on delete cascade, level int not null default 0, level_at timestamptz not null default now(), stopped_at timestamptz, reason text not null default '', judged_from timestamptz not null default now() - interval '30 days');
-- One row for each person and campaign. The unique pair is what makes a campaign go out only once.
create table if not exists send_mail (
  id bigint generated always as identity primary key, campaign_id uuid not null references email_campaigns on delete cascade, user_id uuid not null references users on delete cascade, contact_id uuid references contacts on delete set null, email text not null, vars jsonb not null default '{}', token text not null unique,
  state text not null default 'waiting' check (state in ('waiting','taken','sent','failed','skipped')), batch uuid, remote_id text, note text not null default '', taken_at timestamptz, sent_at timestamptz, delivered_at timestamptz, bounced_at timestamptz, complained_at timestamptz, left_at timestamptz, opened_at timestamptz, opens int not null default 0, clicked_at timestamptz, clicks int not null default 0, app text not null default '', unique (campaign_id, email)
);
create index if not exists send_mail_queue on send_mail (campaign_id, state, id);
create index if not exists send_mail_user on send_mail (user_id, sent_at);
create index if not exists send_mail_contact on send_mail (contact_id);
create table if not exists send_clicks (campaign_id uuid not null references email_campaigns on delete cascade, n int not null, clicks int not null default 0, primary key (campaign_id, n));
-- Messages of the provider that were already handled.
create table if not exists send_events (id text primary key, created_at timestamptz not null default now());
-- The exact email that was approved, with the links it had.
alter table email_campaigns add column if not exists mail jsonb;
-- A campaign that went out stays in the background after it was deleted, because its unsubscribe links have to work.
alter table email_campaigns add column if not exists removed_at timestamptz;
alter table email_campaigns drop constraint if exists email_campaigns_status_check;
alter table email_campaigns add constraint email_campaigns_status_check check (status in ('draft','sending','scheduled','sent','failed','paused'));
create index if not exists email_campaigns_due on email_campaigns (status) where mail is not null and status in ('sending','scheduled');
