-- Idempotent. Applied on boot and by `npm run ingest`.
create table if not exists icons (
  id text primary key, name text not null, category text not null, tags text[] not null, keywords text[] not null, description text not null,
  shape jsonb not null, anim text not null, sound text not null, version text not null, kind text not null , base text
);
alter table icons drop constraint if exists icons_kind_check;
create index if not exists icons_category on icons (category);
create table if not exists meta (key text primary key, value text not null);
create table if not exists users (
  id uuid primary key default gen_random_uuid(), email text not null unique, name text not null, pass text not null,
  plan text not null default 'free' check (plan in ('free','pro')), stripe_customer text unique, plan_until timestamptz, created_at timestamptz not null default now()
);
-- Testing only, see lib/server/testing.ts. A production server ignores both.
alter table users add column if not exists temp_pass boolean not null default false;
create table if not exists test_access (user_id uuid primary key references users on delete cascade, created_at timestamptz not null default now());
create table if not exists sessions (token_hash text primary key, user_id uuid not null references users on delete cascade, expires_at timestamptz not null);
create index if not exists sessions_user on sessions (user_id);
create table if not exists favorites (user_id uuid not null references users on delete cascade, kind text not null, item_id text not null, created_at timestamptz not null default now(), primary key (user_id, kind, item_id));
create table if not exists collections (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, folder text not null default '',
  share_token text unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists collections_user on collections (user_id);
create table if not exists collection_items (collection_id uuid not null references collections on delete cascade, kind text not null, item_id text not null, position int not null, primary key (collection_id, kind, item_id));
create table if not exists events (id bigint generated always as identity primary key, user_id uuid references users on delete set null, type text not null check (type in ('view','copy','download')), kind text not null, item_id text not null, format text not null default '', created_at timestamptz not null default now());
create index if not exists events_rank on events (type, created_at);
create index if not exists events_user on events (user_id, created_at desc);
create table if not exists presets (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, data jsonb not null, created_at timestamptz not null default now());
create table if not exists api_keys (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, prefix text not null, hash text not null unique, created_at timestamptz not null default now(), last_used_at timestamptz);
create table if not exists inquiries (id uuid primary key default gen_random_uuid(), name text not null, email text not null, service text not null, budget text not null, message text not null, created_at timestamptz not null default now());
create table if not exists stripe_events (id text primary key, created_at timestamptz not null default now());

-- Email Studio
create table if not exists email_designs (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, kind text not null default 'design' check (kind in ('design','template')),
  collection text not null default '', template_id text, share_token text unique, doc jsonb not null, rev int not null default 1, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists email_designs_user on email_designs (user_id, updated_at desc);
create table if not exists email_versions (id uuid primary key default gen_random_uuid(), design_id uuid not null references email_designs on delete cascade, label text not null default '', doc jsonb not null, created_at timestamptz not null default now());
create index if not exists email_versions_design on email_versions (design_id, created_at desc);
create table if not exists email_blocks (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, data jsonb not null, created_at timestamptz not null default now());
create index if not exists email_blocks_user on email_blocks (user_id);
create table if not exists email_brands (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, data jsonb not null, active boolean not null default false, updated_at timestamptz not null default now());
create index if not exists email_brands_user on email_brands (user_id);
create table if not exists email_assets (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, mime text not null, w int not null, h int not null, size int not null, bytes bytea not null, created_at timestamptz not null default now());
create index if not exists email_assets_user on email_assets (user_id, created_at desc);
-- One table for AI providers, sending platforms and MCP servers. Secrets are AES-256-GCM sealed and never leave the server.
create table if not exists connections (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, kind text not null check (kind in ('ai','send','mcp')), provider text not null, name text not null,
  config jsonb not null default '{}', secret text, status text not null default 'new' check (status in ('new','ok','error')), message text not null default '', checked_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists connections_user on connections (user_id, kind);
create table if not exists connection_log (id bigint generated always as identity primary key, user_id uuid not null references users on delete cascade, connection_id uuid references connections on delete set null, action text not null, ok boolean not null, message text not null default '', created_at timestamptz not null default now());
create index if not exists connection_log_user on connection_log (user_id, created_at desc);
create table if not exists email_campaigns (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, design_id uuid references email_designs on delete set null, connection_id uuid references connections on delete set null, name text not null,
  status text not null default 'draft' check (status in ('draft','sending','scheduled','sent','failed')), settings jsonb not null default '{}', doc jsonb, remote_id text, message text not null default '', stats jsonb, approved_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists email_campaigns_user on email_campaigns (user_id, updated_at desc);
create table if not exists email_chats (id bigint generated always as identity primary key, user_id uuid not null references users on delete cascade, design_id uuid not null references email_designs on delete cascade, role text not null check (role in ('user','assistant')), content text not null, meta jsonb not null default '{}', created_at timestamptz not null default now());
create index if not exists email_chats_design on email_chats (design_id, id);
-- OAuth for MCP clients that cannot send a key, such as Claude and ChatGPT on the web.
create table if not exists oauth_clients (id text primary key, name text not null, redirect_uris text[] not null, created_at timestamptz not null default now());
create table if not exists oauth_codes (code_hash text primary key, client_id text not null references oauth_clients on delete cascade, user_id uuid not null references users on delete cascade, redirect_uri text not null, challenge text not null, resource text not null, expires_at timestamptz not null);
create table if not exists oauth_tokens (token_hash text primary key, kind text not null check (kind in ('access','refresh')), client_id text not null references oauth_clients on delete cascade, user_id uuid not null references users on delete cascade, resource text not null, expires_at timestamptz not null, created_at timestamptz not null default now());
create index if not exists oauth_tokens_user on oauth_tokens (user_id);
-- A tool on an outside MCP server that can change something waits here until the person answers.
create table if not exists ai_approvals (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, tool text not null, ok boolean, created_at timestamptz not null default now());
-- Email Studio 3: comments, personal library, confirmed addresses
create table if not exists email_comments (id uuid primary key default gen_random_uuid(), design_id uuid not null references email_designs on delete cascade, user_id uuid not null references users on delete cascade, author text not null, node text not null default '', body text not null, done boolean not null default false, created_at timestamptz not null default now());
create index if not exists email_comments_design on email_comments (design_id, created_at);
create table if not exists email_library (user_id uuid primary key references users on delete cascade, data jsonb not null default '{}', updated_at timestamptz not null default now());
alter table users add column if not exists verified_at timestamptz;
create table if not exists email_codes (user_id uuid primary key references users on delete cascade, hash text not null, tries int not null default 0, expires_at timestamptz not null);
-- Files can live in S3 or Vercel Blob. Then `bytes` is empty and `key` says where the file is.
alter table email_assets alter column bytes drop not null;
alter table email_assets add column if not exists store text not null default 'db' check (store in ('db','s3','blob'));
alter table email_assets add column if not exists key text;
alter table email_assets add column if not exists url text;
alter table email_assets add column if not exists folder text not null default '';
alter table email_assets add column if not exists alt text not null default '';
alter table email_assets add column if not exists collection text not null default '';
alter table email_assets add constraint email_assets_has_file check (bytes is not null or key is not null);
-- A deleted email waits in the trash before it is gone.
alter table email_designs add column if not exists deleted_at timestamptz;
create index if not exists email_designs_trash on email_designs (deleted_at) where deleted_at is not null;
-- A collection exists on its own now, and can carry a brand kit.
create table email_collections (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, name text not null, brand_id uuid references email_brands on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (user_id, name)
);
insert into email_collections (user_id, name) select distinct user_id, collection from email_designs where collection <> '' on conflict do nothing;
-- Saved blocks that stay linked to the emails they are used in.
alter table email_blocks add column if not exists rev int not null default 1;
alter table email_blocks add column if not exists updated_at timestamptz not null default now();
-- Test emails sent by Gr8r itself, one row for each message. The daily limit counts these rows, so it holds on every server instance.
create table email_tests (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, design_id uuid references email_designs on delete set null, address text not null, subject text not null,
  provider text not null, message_id text, status text not null default 'queued' check (status in ('queued','delivered','bounced','failed')), reason text not null default '', created_at timestamptz not null default now(), checked_at timestamptz
);
create index email_tests_user on email_tests (user_id, created_at desc);
