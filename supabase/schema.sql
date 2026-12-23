-- Vrlss chat schema. Apply after selecting the dedicated Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  username text not null unique check (username ~ '^[A-Za-z0-9_]{3,24}
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text,
  kind text not null default 'text' check (kind in ('text','voice','image','video','file')),
  file_url text,
  file_name text,
  file_size bigint,
  duration integer,
  waveform integer[],
  reply_to uuid references public.messages(id) on delete set null,
  created_at timestamptz not null default now(),
  views_count integer not null default 0,
  constraint message_has_payload check (
    (kind='text' and content is not null and length(trim(content)) between 1 and 12000)
    or (kind<>'text' and file_url is not null)
  )
);
create table if not exists public.message_views (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key(message_id,user_id)
);

create index if not exists messages_created_at_idx on public.messages(created_at desc);
create index if not exists messages_user_id_idx on public.messages(user_id);
create index if not exists message_views_message_idx on public.message_views(message_id);

create or replace function public.increment_message_views()
returns trigger language plpgsql security definer set search_path = ''
as $
begin
  update public.messages set views_count = views_count + 1 where id = new.message_id;
  return new;
end;
$;
drop trigger if exists message_view_count_increment on public.message_views;
create trigger message_view_count_increment after insert on public.message_views
for each row execute procedure public.increment_message_views();
revoke all on function public.increment_message_views() from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, name, username, telegram_username)
  values (new.id, coalesce(new.raw_user_meta_data->>'name',''), coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)), nullif(new.raw_user_meta_data->>'telegram_username',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.message_views enable row level security;

create policy "Profiles are visible to signed-in users" on public.profiles
for select to authenticated using (true);
create policy "Users create their own profile" on public.profiles
for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users update their own profile" on public.profiles
for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Signed-in users can read chat messages" on public.messages
for select to authenticated using (true);
create policy "Users send messages as themselves" on public.messages
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete their own messages" on public.messages
for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Message views are visible to signed-in users" on public.message_views
for select to authenticated using (true);
create policy "Users mark messages viewed" on public.message_views
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users remove own views" on public.message_views
for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant select, insert, delete on public.message_views to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
 ('chat-files','chat-files',true,52428800,array['image/*','video/*','audio/*','application/pdf','text/plain','application/zip','application/octet-stream']),
 ('avatars','avatars',true,5242880,array['image/*'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "Chat files readable by everyone" on storage.objects
for select to authenticated using (bucket_id in ('chat-files','avatars'));
create policy "Users upload files into own folder" on storage.objects
for insert to authenticated with check (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update files in own folder" on storage.objects
for update to authenticated using (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete files in own folder" on storage.objects
for delete to authenticated using (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.message_views;
),
  telegram_username text check (telegram_username is null or telegram_username ~ '^[A-Za-z0-9_]{5,32}
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text,
  kind text not null default 'text' check (kind in ('text','voice','image','video','file')),
  file_url text,
  file_name text,
  file_size bigint,
  duration integer,
  waveform integer[],
  reply_to uuid references public.messages(id) on delete set null,
  created_at timestamptz not null default now(),
  views_count integer not null default 0,
  constraint message_has_payload check (
    (kind='text' and content is not null and length(trim(content)) between 1 and 12000)
    or (kind<>'text' and file_url is not null)
  )
);
create table if not exists public.message_views (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key(message_id,user_id)
);

create index if not exists messages_created_at_idx on public.messages(created_at desc);
create index if not exists messages_user_id_idx on public.messages(user_id);
create index if not exists message_views_message_idx on public.message_views(message_id);

create or replace function public.increment_message_views()
returns trigger language plpgsql security definer set search_path = ''
as $
begin
  update public.messages set views_count = views_count + 1 where id = new.message_id;
  return new;
end;
$;
drop trigger if exists message_view_count_increment on public.message_views;
create trigger message_view_count_increment after insert on public.message_views
for each row execute procedure public.increment_message_views();
revoke all on function public.increment_message_views() from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.message_views enable row level security;

create policy "Profiles are visible to signed-in users" on public.profiles
for select to authenticated using (true);
create policy "Users create their own profile" on public.profiles
for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users update their own profile" on public.profiles
for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Signed-in users can read chat messages" on public.messages
for select to authenticated using (true);
create policy "Users send messages as themselves" on public.messages
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete their own messages" on public.messages
for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Message views are visible to signed-in users" on public.message_views
for select to authenticated using (true);
create policy "Users mark messages viewed" on public.message_views
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users remove own views" on public.message_views
for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant select, insert, delete on public.message_views to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
 ('chat-files','chat-files',true,52428800,array['image/*','video/*','audio/*','application/pdf','text/plain','application/zip','application/octet-stream']),
 ('avatars','avatars',true,5242880,array['image/*'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "Chat files readable by everyone" on storage.objects
for select to authenticated using (bucket_id in ('chat-files','avatars'));
create policy "Users upload files into own folder" on storage.objects
for insert to authenticated with check (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update files in own folder" on storage.objects
for update to authenticated using (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete files in own folder" on storage.objects
for delete to authenticated using (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.message_views;
),
  avatar_url text,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text,
  kind text not null default 'text' check (kind in ('text','voice','image','video','file')),
  file_url text,
  file_name text,
  file_size bigint,
  duration integer,
  waveform integer[],
  reply_to uuid references public.messages(id) on delete set null,
  created_at timestamptz not null default now(),
  views_count integer not null default 0,
  constraint message_has_payload check (
    (kind='text' and content is not null and length(trim(content)) between 1 and 12000)
    or (kind<>'text' and file_url is not null)
  )
);
create table if not exists public.message_views (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key(message_id,user_id)
);

create index if not exists messages_created_at_idx on public.messages(created_at desc);
create index if not exists messages_user_id_idx on public.messages(user_id);
create index if not exists message_views_message_idx on public.message_views(message_id);

create or replace function public.increment_message_views()
returns trigger language plpgsql security definer set search_path = ''
as $
begin
  update public.messages set views_count = views_count + 1 where id = new.message_id;
  return new;
end;
$;
drop trigger if exists message_view_count_increment on public.message_views;
create trigger message_view_count_increment after insert on public.message_views
for each row execute procedure public.increment_message_views();
revoke all on function public.increment_message_views() from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.message_views enable row level security;

create policy "Profiles are visible to signed-in users" on public.profiles
for select to authenticated using (true);
create policy "Users create their own profile" on public.profiles
for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users update their own profile" on public.profiles
for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Signed-in users can read chat messages" on public.messages
for select to authenticated using (true);
create policy "Users send messages as themselves" on public.messages
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete their own messages" on public.messages
for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Message views are visible to signed-in users" on public.message_views
for select to authenticated using (true);
create policy "Users mark messages viewed" on public.message_views
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users remove own views" on public.message_views
for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant select, insert, delete on public.message_views to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
 ('chat-files','chat-files',true,52428800,array['image/*','video/*','audio/*','application/pdf','text/plain','application/zip','application/octet-stream']),
 ('avatars','avatars',true,5242880,array['image/*'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "Chat files readable by everyone" on storage.objects
for select to authenticated using (bucket_id in ('chat-files','avatars'));
create policy "Users upload files into own folder" on storage.objects
for insert to authenticated with check (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update files in own folder" on storage.objects
for update to authenticated using (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete files in own folder" on storage.objects
for delete to authenticated using (bucket_id in ('chat-files','avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.message_views;

-- Safe upgrades for databases where the original Vrlss schema was already applied.
alter table public.profiles add column if not exists name text not null default '';
alter table public.profiles add column if not exists telegram_username text;
