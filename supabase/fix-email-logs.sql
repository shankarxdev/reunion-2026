-- Fix email_logs so the app can write and the admin can read them.
-- Run once in Supabase SQL Editor.

alter table public.email_logs add column if not exists body text;

alter table public.email_logs drop constraint if exists email_logs_kind_check;
alter table public.email_logs add constraint email_logs_kind_check
  check (kind in ('invite', 'reminder_2d', 'reminder_1d', 'custom', 'reminder'));

drop policy if exists "Anyone can read email_logs" on public.email_logs;
create policy "Anyone can read email_logs" on public.email_logs for select using (true);

drop policy if exists "Anyone can insert email_logs" on public.email_logs;
create policy "Anyone can insert email_logs" on public.email_logs for insert with check (true);
