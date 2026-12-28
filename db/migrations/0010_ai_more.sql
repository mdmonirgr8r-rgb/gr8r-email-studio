-- Which email a job of the assistant was for, so a person can see where their jobs went.
alter table ai_usage add column if not exists design_id uuid references email_designs on delete set null;
