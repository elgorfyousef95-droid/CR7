create table if not exists public.lelo_recovery_credentials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  recovery_hash text not null,
  failed_attempts integer not null default 0 check (failed_attempts >= 0 and failed_attempts <= 5),
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.lelo_recovery_credentials enable row level security;
revoke all on table public.lelo_recovery_credentials from anon, authenticated;
grant all on table public.lelo_recovery_credentials to service_role;
comment on table public.lelo_recovery_credentials is 'LELO CHAT private recovery hashes; only server-side service role may access this table.';
