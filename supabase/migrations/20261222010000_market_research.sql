-- Market research accounts, profiles, and personal crypto portfolios.
-- Apply this in a dedicated Supabase project. Do not run it on an unrelated project.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_len check (char_length(display_name) <= 80),
  constraint profiles_bio_len check (char_length(bio) <= 500)
);

create table if not exists public.portfolio_holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  asset_id text not null,
  symbol text not null,
  name text not null,
  quantity numeric(28, 12) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portfolio_holdings_quantity_positive check (quantity > 0),
  constraint portfolio_holdings_asset_id_format check (asset_id ~ '^[a-z0-9-]{2,32}$'),
  constraint portfolio_holdings_symbol_len check (char_length(symbol) between 1 and 16),
  constraint portfolio_holdings_name_len check (char_length(name) between 1 and 80),
  constraint portfolio_holdings_user_asset_unique unique (user_id, asset_id)
);

create index if not exists portfolio_holdings_user_id_idx
  on public.portfolio_holdings (user_id);

alter table public.profiles enable row level security;
alter table public.portfolio_holdings enable row level security;
alter table public.profiles force row level security;
alter table public.portfolio_holdings force row level security;

revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.portfolio_holdings from public, anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.portfolio_holdings to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists holdings_select_own on public.portfolio_holdings;
create policy holdings_select_own
  on public.portfolio_holdings
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists holdings_insert_own on public.portfolio_holdings;
create policy holdings_insert_own
  on public.portfolio_holdings
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists holdings_update_own on public.portfolio_holdings;
create policy holdings_update_own
  on public.portfolio_holdings
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists holdings_delete_own on public.portfolio_holdings;
create policy holdings_delete_own
  on public.portfolio_holdings
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();
