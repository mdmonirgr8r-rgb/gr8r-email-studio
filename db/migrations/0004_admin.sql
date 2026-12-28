-- The admin area: who may do what, the second step of the login, and a log that nobody can change.
alter table users add column if not exists suspended_at timestamptz;
alter table users add column if not exists suspended_why text not null default '';
create table if not exists admins (
  user_id uuid primary key references users on delete cascade, role text not null check (role in ('super','reviewer','finance','support')), secret text, enabled_at timestamptz, last_step bigint not null default 0,
  recovery text[] not null default '{}', tries int not null default 0, locked_until timestamptz, created_at timestamptz not null default now()
);
-- One row for each login that has passed the second step. It ends with the login, or after eight hours.
create table if not exists admin_sessions (session_hash text primary key references sessions on delete cascade, user_id uuid not null references admins on delete cascade, expires_at timestamptz not null);
create table if not exists site_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table if not exists site_notices (id uuid primary key default gen_random_uuid(), body text not null, tone text not null default 'info' check (tone in ('info','warn')), ends_at timestamptz, created_at timestamptz not null default now());
-- Names are copied in, so an entry still says who it was after the account is gone.
create table if not exists audit_log (id bigint generated always as identity primary key, at timestamptz not null default now(), actor_id uuid not null, actor text not null, role text not null, action text not null, target text not null default '', detail jsonb not null default '{}', ip text not null default '');
create index if not exists audit_log_action on audit_log (action, id desc);
create or replace function audit_log_is_final() returns trigger language plpgsql as $$ begin raise exception 'The audit log cannot be changed.'; end $$;
create trigger audit_log_no_change before update or delete on audit_log for each row execute function audit_log_is_final();
create trigger audit_log_no_truncate before truncate on audit_log for each statement execute function audit_log_is_final();
