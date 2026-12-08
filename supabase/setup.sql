-- =====================================================================
-- Md. Iktadarul Hoque — portfolio & journal: Supabase setup
-- Run this whole file once in Supabase → SQL Editor. It is safe to re-run.
--
-- Who can do what:
--   • Anyone            → read site content, read applause counts,
--                         send a contact message, applaud an essay.
--   • Site admins only  → edit site content, read & delete messages.
--
-- After running it:
--   1. Authentication → Users → "Add user": create your admin login
--      (email + password). Then turn OFF "Allow new users to sign up"
--      under Authentication → Sign In / Providers.
--   2. Run the line at the very bottom with your admin email to grant
--      that user admin rights.
--   3. Put your Project URL and anon (public) key in config.js.
-- =====================================================================

-- ---------- Admin allow-list ----------
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;
-- No policies: nobody can read or change this table through the public API.

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.site_admins where user_id = auth.uid());
$$;

-- ---------- Site content (one JSON document) ----------
create table if not exists public.portfolio_content (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.portfolio_content enable row level security;

-- Remove the old, insecure "anyone can write" policies if they exist.
drop policy if exists "Read"   on public.portfolio_content;
drop policy if exists "Write"  on public.portfolio_content;
drop policy if exists "Update" on public.portfolio_content;
drop policy if exists "content_public_read"  on public.portfolio_content;
drop policy if exists "content_admin_insert" on public.portfolio_content;
drop policy if exists "content_admin_update" on public.portfolio_content;

create policy "content_public_read" on public.portfolio_content
  for select using (true);
create policy "content_admin_insert" on public.portfolio_content
  for insert to authenticated with check (public.is_site_admin());
create policy "content_admin_update" on public.portfolio_content
  for update to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

-- ---------- Contact messages (write-only for the public) ----------
create table if not exists public.inquiries (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  contact text not null check (char_length(contact) between 3 and 160),
  subject text not null default '' check (char_length(subject) <= 160),
  message text not null check (char_length(message) between 1 and 4000)
);
alter table public.inquiries enable row level security;

drop policy if exists "inquiries_public_insert" on public.inquiries;
drop policy if exists "inquiries_admin_read"    on public.inquiries;
drop policy if exists "inquiries_admin_delete"  on public.inquiries;

create policy "inquiries_public_insert" on public.inquiries
  for insert to anon, authenticated with check (true);
create policy "inquiries_admin_read" on public.inquiries
  for select to authenticated using (public.is_site_admin());
create policy "inquiries_admin_delete" on public.inquiries
  for delete to authenticated using (public.is_site_admin());

-- ---------- Essay applause ----------
create table if not exists public.essay_likes (
  post_id text primary key check (char_length(post_id) <= 120),
  likes integer not null default 0
);
alter table public.essay_likes enable row level security;

drop policy if exists "likes_public_read" on public.essay_likes;
create policy "likes_public_read" on public.essay_likes
  for select using (true);
-- No insert/update policies: counts change only through applaud() below.

create or replace function public.applaud(p_post_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  if p_post_id is null or char_length(p_post_id) = 0 or char_length(p_post_id) > 120 then
    raise exception 'invalid post id';
  end if;
  -- Only essays that exist in the published content can be applauded.
  if not exists (
    select 1
    from public.portfolio_content c, jsonb_array_elements(c.payload -> 'blogs') b
    where b ->> 'id' = p_post_id
  ) then
    raise exception 'unknown post';
  end if;

  insert into public.essay_likes as l (post_id, likes)
  values (p_post_id, 1)
  on conflict (post_id) do update set likes = l.likes + 1
  returning likes into new_count;
  return new_count;
end;
$$;

revoke all on function public.applaud(text) from public;
grant execute on function public.applaud(text) to anon, authenticated;

-- ---------- Grant admin rights (edit the email, then run) ----------
-- insert into public.site_admins (user_id)
-- select id from auth.users where email = 'you@example.com'
-- on conflict do nothing;
