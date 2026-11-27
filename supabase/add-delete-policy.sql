-- Run once in Supabase SQL Editor so admin can delete guests
create policy "Anyone can delete rsvps" on public.rsvps for delete using (true);
