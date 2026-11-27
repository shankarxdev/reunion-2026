-- One RSVP per email (hosts included). Safe to re-run.
-- If this fails, remove duplicate emails in the rsvps table first.

create unique index if not exists rsvps_email_unique_idx on public.rsvps (lower(email));
