# The Yunis — Deployment & Architecture Guide

Personal brand website for **Yunis Adhikari** (`yunisadhikari.com.np`), Damak, Jhapa, Nepal.

## Runtime Architecture (AI Studio / Cloud Run)
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Lucide icons.
- **Backend**: Express (`server.ts`) serving both `/api/*` and the Vite SPA.
- **Database**: PostgreSQL (Cloud SQL in AI Studio runtime) via Drizzle ORM (`src/db/schema.ts`).
- **Authentication**: Firebase Google Sign-In verified cryptographically on the server via `firebase-admin/auth`, with owner authorization strictly checked against the PostgreSQL `users` table (`is_owner = true` AND `is_suspended = false`).
- **Default Owner Email**: `yunisadhikari.tu@gmail.com` (configurable via `OWNER_EMAIL` env var).

## Routes
- `/` and `/home` — Homepage
- `/about` — About Me
- `/journey` — My Journey Timeline
- `/projects` — Approved Projects Portfolio
- `/notes` — BBS Notes Archive (subject/chapter hierarchy, zoomable PDF & image viewer, free/premium gating)
- `/blogs` and `/blogs/:slug` — Essays & Articles
- `/gallery` — Photo Gallery with Full-Screen Viewer
- `/contact` — Contact Form
- `/admin` — Private Owner-Only CMS Dashboard (not linked in public navigation)

## Deploying to GitHub & Vercel (or External Hosting)
1. Push this repository to a private or public GitHub repository.
2. **Option A — Full-Stack Node Hosting (Render / Railway / Cloud Run)**:
   - Provision a PostgreSQL database and set `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, `APP_URL=https://yunisadhikari.com.np`, and `OWNER_EMAIL=yunisadhikari.tu@gmail.com`.
   - Build command: `npm run build`
   - Start command: `npm start`
3. **Option B — External Supabase Migration Blueprint**:
   - Open `supabase/migrations/001_initial_schema.sql` and execute it in your Supabase SQL Editor.
   - Configure Supabase Storage buckets (`notes`, `gallery`, `blog-covers`) with public read on gallery/covers and authenticated owner write.
   - Enable Google OAuth inside Supabase Authentication and add `https://yunisadhikari.com.np` to Redirect URLs.
   - Sign in once with `yunisadhikari.tu@gmail.com`, then promote the owner row in SQL Editor:
     `UPDATE public.users SET is_owner = TRUE, is_suspended = FALSE WHERE email = 'yunisadhikari.tu@gmail.com';`
   - Connect `yunisadhikari.com.np` inside Vercel/hosting DNS settings (A/CNAME records).
   - Never expose any service-role key inside frontend environment variables.
