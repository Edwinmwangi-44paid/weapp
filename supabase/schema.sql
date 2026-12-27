-- Pulse Messaging & Calls — Supabase Schema
-- Run this in your Supabase SQL Editor

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  phone text unique not null,
  username text unique,
  display_name text not null default 'You',
  bio text not null default 'Available',
  avatar_color text not null default '#3B82F6',
  avatar_url text,
  online boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  recipient_id text not null,
  body text not null,
  is_system boolean not null default false,
  call_type text check (call_type in ('voice', 'video')),
  media_url text,
  media_type text check (media_type in ('image', 'video', 'file')),
  file_name text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.statuses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  text text not null,
  bg_color text not null default '#1E3A8A',
  media_url text,
  media_type text check (media_type in ('image', 'video')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.statuses enable row level security;

-- Profiles policies
drop policy if exists "Public profiles are viewable by authenticated users" on public.profiles;
create policy "Public profiles are viewable by authenticated users"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- Messages policies
create policy "Users can view their messages"
  on public.messages for select
  to authenticated
  using (auth.uid() = sender_id or recipient_id = auth.uid()::text);

create policy "Users can send messages"
  on public.messages for insert
  to authenticated
  with check (auth.uid() = sender_id);

create policy "Recipients can mark messages as read"
  on public.messages for update
  to authenticated
  using (recipient_id = auth.uid()::text)
  with check (recipient_id = auth.uid()::text);

-- Statuses policies
create policy "Authenticated users can view active statuses"
  on public.statuses for select
  to authenticated
  using (expires_at > now());

create policy "Users can post their own statuses"
  on public.statuses for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Storage bucket for avatars, chat media, and statuses
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

create policy "Public can view media"
  on storage.objects for select
  using (bucket_id = 'media');

create policy "Authenticated users can upload media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media');

-- Auto-create profile on user signup & backfill existing auth.users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, phone, display_name)
  values (new.id, coalesce(new.email, new.phone, new.id::text), coalesce(split_part(new.email, '@', 1), new.phone, 'User'))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.profiles (id, phone, display_name)
select id, coalesce(email, phone, id::text), coalesce(split_part(email, '@', 1), phone, 'User')
from auth.users
on conflict (id) do nothing;

-- Groups & Channels
create table if not exists public.rooms (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text not null check (type in ('group', 'channel')),
  description text not null default '',
  avatar_color text not null default '#3B82F6',
  created_by uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz not null default now()
);

create table if not exists public.room_members (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.rooms(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  unique(room_id, user_id)
);

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;

drop policy if exists "Authenticated users can view rooms" on public.rooms;
create policy "Authenticated users can view rooms"
  on public.rooms for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can create rooms" on public.rooms;
create policy "Authenticated users can create rooms"
  on public.rooms for insert
  to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "Authenticated users can view room_members" on public.room_members;
create policy "Authenticated users can view room_members"
  on public.room_members for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can add room_members" on public.room_members;
create policy "Authenticated users can add room_members"
  on public.room_members for insert
  to authenticated
  with check (true);
