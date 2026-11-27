-- Back in Kolkata Reunion Night — database setup
-- Supabase → SQL Editor → paste this whole file → Run
-- Safe to re-run: drops and recreates tables (wipes RSVP data).

drop table if exists public.email_logs cascade;
drop table if exists public.rsvps cascade;

create extension if not exists "pgcrypto";

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  email text not null check (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'),
  status text not null check (status in ('yes', 'maybe', 'no')),
  guests_count integer not null default 0 check (guests_count >= 0 and guests_count <= 1),
  guest_name text check (guest_name is null or char_length(trim(guest_name)) between 1 and 80),
  preferences text[] not null default '{}',
  message text check (message is null or char_length(message) <= 280),
  invite_sent_at timestamptz,
  reminder_2d_sent_at timestamptz,
  reminder_1d_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index rsvps_created_at_idx on public.rsvps (created_at desc);
create unique index rsvps_email_unique_idx on public.rsvps (lower(email));

create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  rsvp_id uuid references public.rsvps (id) on delete set null,
  to_email text not null,
  kind text not null check (kind in ('invite', 'reminder_2d', 'reminder_1d', 'custom', 'reminder')),
  subject text not null,
  body text,
  status text not null check (status in ('sent', 'failed')),
  error text,
  created_at timestamptz not null default now()
);

create index email_logs_created_at_idx on public.email_logs (created_at desc);

alter table public.rsvps enable row level security;
alter table public.email_logs enable row level security;

create policy "Anyone can read rsvps" on public.rsvps for select using (true);
create policy "Anyone can insert rsvps" on public.rsvps for insert with check (true);
create policy "Anyone can update rsvps" on public.rsvps for update using (true);
create policy "Anyone can delete rsvps" on public.rsvps for delete using (true);

create policy "Anyone can read email_logs" on public.email_logs for select using (true);
create policy "Anyone can insert email_logs" on public.email_logs for insert with check (true);

do $$
begin
  alter publication supabase_realtime add table public.rsvps;
exception when duplicate_object then null;
end $$;

-- Event settings (editable from /admin)
create table if not exists public.event_settings (
  id int primary key default 1 check (id = 1),
  title text not null,
  hosts text not null,
  date_label text not null,
  time_label text not null,
  start_iso timestamptz not null,
  end_iso timestamptz not null,
  dress_code text not null,
  city text not null,
  venue_name text not null,
  venue_address text not null,
  maps_url text not null,
  updated_at timestamptz not null default now()
);

alter table public.event_settings enable row level security;

drop policy if exists "Anyone can read event_settings" on public.event_settings;
create policy "Anyone can read event_settings" on public.event_settings for select using (true);
drop policy if exists "Anyone can update event_settings" on public.event_settings;
create policy "Anyone can update event_settings" on public.event_settings for update using (true);
drop policy if exists "Anyone can insert event_settings" on public.event_settings;
create policy "Anyone can insert event_settings" on public.event_settings for insert with check (true);

insert into public.event_settings (
  id, title, hosts, date_label, time_label, start_iso, end_iso,
  dress_code, city, venue_name, venue_address, maps_url
) values (
  1,
  'Back in Kolkata · Reunion Night',
  'Sristhi & Shankar',
  'Friday, December 4, 2026',
  '5:00 PM onwards',
  '2026-12-04T11:30:00.000Z',
  '2026-12-05T02:30:00.000Z',
  'Smart Casual / Party',
  'Kolkata, West Bengal',
  'Venue to be announced',
  'Kolkata, West Bengal',
  'https://maps.google.com/?q=Kolkata,+West+Bengal'
)
on conflict (id) do nothing;
