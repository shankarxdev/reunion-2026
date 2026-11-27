# Back in Kolkata · Reunion Night RSVP

Mobile-first RSVP for **Sristhi & Shankar** — Friday, **December 4, 2026**, 5:00 PM onwards IST, Kolkata.

**Vite · React · Tailwind · Lucide · Supabase · Gmail (Vercel `/api`)**

---

## Quick start

```bash
npm install
cp .env.example .env   # fill Supabase + Gmail values
npm run dev
```

Without Supabase keys the app runs in local demo mode.

---

## Database

Run **`supabase/setup.sql`** once in the Supabase SQL Editor (creates `rsvps` + `email_logs`, enables RLS + realtime). Re-running wipes RSVP data.

| Column | Notes |
|--------|--------|
| `name`, `email` | Required |
| `status` | `yes` / `maybe` / `no` |
| `guests_count`, `guest_name` | +1 companion |
| `preferences`, `message` | Drink poll + note |
| `invite_sent_at`, `reminder_*_sent_at` | Mail flags |

---

## Email + reminders

| Route | Purpose |
|-------|---------|
| `POST /api/send-invite` | Invite after RSVP |
| `POST /api/send-reminders` | Admin manual blast (`days`: 1 or 2) |
| `POST /api/send-custom` | Admin custom message |
| `POST /api/send-guest-reminder` | Per-guest reminder |

**Vercel env (Production):**  
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_USERNAME`, `VITE_ADMIN_PASSWORD`,  
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`,  
`GMAIL_USER`, `GMAIL_APP_PASSWORD`, `SITE_URL`

---

## Features

- Hero, countdown, venue, Google Calendar / Maps  
- RSVP with email, +1 name, drink poll, note  
- Live guest wall + host dashboard at `/admin` (CSV + Notify)  
- Invite email + automatic reminders  

Event copy: `src/lib/event.js`

---

## Scripts

| Command | What it does |
|---------|----------------|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run preview` | Preview production |
