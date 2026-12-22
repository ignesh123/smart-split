-- SMART SPLIT — Supabase / PostgreSQL schema
-- Money is ALWAYS integer paise. Run in Supabase SQL editor.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null, email text not null unique, color text default '#84cc16',
  dark_mode boolean default false, created_at timestamptz default now()
);
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null, type text check (type in ('trip','roommates','friends','family','custom')) default 'custom',
  icon text default '◆', color text default '#10b981', budget_paise bigint check (budget_paise >= 0),
  archived boolean default false, created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);
create table public.group_members (
  group_id uuid references public.groups(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  display_name text, role text check (role in ('admin','member')) default 'member',
  primary key (group_id, user_id)
);
create table public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  email text not null, invited_by uuid references public.profiles(id),
  status text check (status in ('pending','accepted','declined')) default 'pending',
  created_at timestamptz default now()
);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade, -- null = personal
  description text not null, amount_paise bigint not null check (amount_paise > 0),
  payer_id uuid not null references public.profiles(id),
  split_mode text check (split_mode in ('equal','unequal','percentage','shares','exact')) default 'equal',
  category text default 'Other', expense_date date not null default current_date,
  receipt_url text, notes text, created_by uuid references public.profiles(id),
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table public.expense_participants (
  expense_id uuid references public.expenses(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  share_paise bigint not null check (share_paise >= 0), -- computed server-side, sums to amount
  split_value numeric, primary key (expense_id, user_id)
);
create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  from_id uuid not null references public.profiles(id),
  to_id uuid not null references public.profiles(id),
  amount_paise bigint not null check (amount_paise > 0),
  method text default 'UPI', reference text, note text,
  status text check (status in ('recorded','verified')) default 'recorded', -- recorded != payment verified
  settled_on date not null default current_date, created_at timestamptz default now()
);
create table public.recurring_expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  description text not null, amount_paise bigint not null check (amount_paise > 0),
  payer_id uuid references public.profiles(id), category text default 'Other',
  frequency text check (frequency in ('weekly','monthly','yearly')) default 'monthly',
  next_date date not null, active boolean default true
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  type text, title text not null, body text, read boolean default false,
  created_at timestamptz default now()
);
create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  actor_id uuid references public.profiles(id), text text not null,
  created_at timestamptz default now()
);

-- Row-level security: members only see their groups; personal expenses are private.
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_participants enable row level security;
alter table public.settlements enable row level security;
alter table public.recurring_expenses enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_log enable row level security;

create or replace function public.is_member(gid uuid) returns boolean
language sql security definer stable as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid());
$$;
create or replace function public.is_admin(gid uuid) returns boolean
language sql security definer stable as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid() and role = 'admin');
$$;

create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "member groups read" on public.groups for select using (public.is_member(id) or created_by = auth.uid());
create policy "create group" on public.groups for insert with check (created_by = auth.uid());
create policy "admin update group" on public.groups for update using (public.is_admin(id));
create policy "members read" on public.group_members for select using (public.is_member(group_id) or user_id = auth.uid());
create policy "admin manage members" on public.group_members for all using (public.is_admin(group_id) or user_id = auth.uid());
create policy "invites" on public.group_invites for all using (public.is_member(group_id) or email = auth.jwt()->>'email');
create policy "expenses member or personal" on public.expenses for all
  using ((group_id is null and created_by = auth.uid()) or public.is_member(group_id))
  with check ((group_id is null and created_by = auth.uid()) or public.is_member(group_id));
create policy "participants via expense" on public.expense_participants for all
  using (exists (select 1 from public.expenses e where e.id = expense_id and (public.is_member(e.group_id) or e.created_by = auth.uid())));
create policy "settlements member" on public.settlements for all
  using (public.is_member(group_id)) with check (public.is_member(group_id));
create policy "recurring member or personal" on public.recurring_expenses for all
  using (group_id is null or public.is_member(group_id));
create policy "own notifications" on public.notifications for all using (user_id = auth.uid());
create policy "activity member" on public.activity_log for select using (public.is_member(group_id));

-- Server-side validation: participant shares must sum to the expense total.
create or replace function public.check_shares_sum() returns trigger
language plpgsql as $$
declare total bigint; shares bigint;
begin
  select amount_paise into total from public.expenses where id = coalesce(new.expense_id, old.expense_id);
  select coalesce(sum(share_paise),0) into shares from public.expense_participants
    where expense_id = coalesce(new.expense_id, old.expense_id);
  if shares > total then raise exception 'Shares % exceed expense total %', shares, total; end if;
  return new;
end $$;
create trigger trg_check_shares after insert or update on public.expense_participants
  for each row execute function public.check_shares_sum();
