-- Run this once in the Supabase SQL editor before using the app.
--
-- Creates the table if it doesn't exist yet, or migrates an existing
-- `summaries` table (found with `summary_json` instead of `summary`,
-- and no `url` column) to the shape the app expects.

create table if not exists summaries (
  video_id text primary key,
  url text not null default '',
  summary jsonb not null,
  comment_count integer not null,
  created_at timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_name = 'summaries' and column_name = 'summary_json'
  ) then
    alter table summaries rename column summary_json to summary;
  end if;
end $$;

alter table summaries add column if not exists url text not null default '';
