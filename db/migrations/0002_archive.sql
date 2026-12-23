-- An archived email leaves the workspace lists and keeps everything it has. Nothing is deleted, and it can come back at any time.
alter table email_designs add column if not exists archived_at timestamptz;
