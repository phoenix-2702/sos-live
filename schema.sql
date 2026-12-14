create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, full_name text, phone text, city text,
 preferred_language text default 'English', emergency_number text default '112', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.trusted_contacts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, relation text, phone text, email text, created_at timestamptz not null default now()
);
create table if not exists public.emergency_alerts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 note text, latitude double precision, longitude double precision, status text not null default 'active' check(status in ('active','resolved','cancelled')),
 created_at timestamptz not null default now(), resolved_at timestamptz
);
create table if not exists public.incidents (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 text text not null, created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.trusted_contacts enable row level security;
alter table public.emergency_alerts enable row level security;
alter table public.incidents enable row level security;
drop policy if exists "profile owner only" on public.profiles;
create policy "profile owner only" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "contacts owner only" on public.trusted_contacts;
create policy "contacts owner only" on public.trusted_contacts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "alerts owner only" on public.emergency_alerts;
create policy "alerts owner only" on public.emergency_alerts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "incidents owner only" on public.incidents;
create policy "incidents owner only" on public.incidents for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
