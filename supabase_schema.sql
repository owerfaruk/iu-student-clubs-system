-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- PROFILES (Users)
create table profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text unique not null,
  full_name text,
  role text check (role in ('student', 'president')) default 'student',
  avatar_url text,
  updated_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for profiles
alter table profiles enable row level security;
create policy "Public profiles are viewable by everyone." on profiles for select using (true);
create policy "Users can insert their own profile." on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile." on profiles for update using (auth.uid() = id);

-- CLUBS
create table clubs (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  description text,
  image_url text,
  category text,
  president_id uuid references profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for clubs
alter table clubs enable row level security;
create policy "Clubs are viewable by everyone." on clubs for select using (true);
create policy "Presidents can insert clubs." on clubs for insert with check (auth.uid() = president_id);
create policy "Presidents can update own clubs." on clubs for update using (auth.uid() = president_id);

-- CLUB MEMBERS
create table club_members (
  id uuid default uuid_generate_v4() primary key,
  club_id uuid references clubs(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(club_id, user_id)
);

-- Enable RLS for club_members
alter table club_members enable row level security;
create policy "Club members are viewable by everyone." on club_members for select using (true);
create policy "Users can join clubs." on club_members for insert with check (auth.uid() = user_id);
create policy "Presidents can remove members." on club_members for delete using (
  exists (
    select 1 from clubs where id = club_members.club_id and president_id = auth.uid()
  )
  or auth.uid() = user_id -- Users can leave
);

-- EVENTS
create table events (
  id uuid default uuid_generate_v4() primary key,
  club_id uuid references clubs(id) on delete cascade not null,
  title text not null,
  description text,
  date timestamp with time zone not null,
  location text,
  image_url text,
  capacity int default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_by uuid references profiles(id) -- Helper to track creator if needed
);

-- Enable RLS for events
alter table events enable row level security;
create policy "Events are viewable by everyone." on events for select using (true);
create policy "Presidents can insert events." on events for insert with check (
  exists (
    select 1 from clubs where id = events.club_id and president_id = auth.uid()
  )
);

-- EVENT REGISTRATIONS
create table event_registrations (
  id uuid default uuid_generate_v4() primary key,
  event_id uuid references events(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  qr_code_data text, -- Could be just uuid strings
  registered_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(event_id, user_id)
);

-- Enable RLS for registrations
alter table event_registrations enable row level security;
create policy "Users can see own registrations." on event_registrations for select using (auth.uid() = user_id);
create policy "Presidents can see registrations for their events." on event_registrations for select using (
  exists (
    select 1 from events join clubs on events.club_id = clubs.id
    where events.id = event_registrations.event_id and clubs.president_id = auth.uid()
  )
);
create policy "Users can register." on event_registrations for insert with check (auth.uid() = user_id);

-- NOTIFICATIONS
create table notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  message text not null,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for notifications
alter table notifications enable row level security;
create policy "Users can see own notifications." on notifications for select using (auth.uid() = user_id);
create policy "Users can update own notifications." on notifications for update using (auth.uid() = user_id);
-- System triggers/functions usually bypass RLS or are Security Definer

-- MESSAGES (Community Chat)
create table messages (
  id uuid default uuid_generate_v4() primary key,
  club_id uuid references clubs(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for messages
alter table messages enable row level security;
create policy "Messages viewable by club members." on messages for select using (
  exists (
    select 1 from club_members where club_id = messages.club_id and user_id = auth.uid()
  )
);
create policy "Members can insert messages." on messages for insert with check (
  exists (
    select 1 from club_members where club_id = messages.club_id and user_id = auth.uid()
  )
  and auth.uid() = user_id
);

-- TRIGGER: Auto-create profile on signup
-- This assumes standard Supabase auth setup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', coalesce(new.raw_user_meta_data->>'role', 'student'));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
