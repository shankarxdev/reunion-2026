-- Event details editable from /admin
-- Run once in Supabase SQL Editor.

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

do $$
begin
  alter publication supabase_realtime add table public.event_settings;
exception when duplicate_object then null;
end $$;
