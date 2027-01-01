-- Supabase PostgreSQL Migration & Row Level Security Blueprint
-- Project: The Yunis (Yunis Adhikari — Damak, Jhapa, Nepal)
-- Note: Use this migration if deploying externally to Supabase PostgreSQL.
-- Never expose SUPABASE_SERVICE_ROLE_KEY in frontend code.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users table (source of truth for owner authorization)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT auth.uid(),
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  is_owner BOOLEAN NOT NULL DEFAULT FALSE,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper function checking DB owner privileges (never trusts user_metadata.role)
CREATE OR REPLACE FUNCTION public.is_verified_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = auth.uid()
      AND is_owner = TRUE
      AND is_suspended = FALSE
  );
$$;

-- 2. Site Config
CREATE TABLE IF NOT EXISTS public.cms_site_config (
  id SERIAL PRIMARY KEY,
  brand_name TEXT NOT NULL DEFAULT 'The Yunis',
  owner_name TEXT NOT NULL DEFAULT 'Yunis Adhikari',
  headline TEXT NOT NULL DEFAULT 'Student | Entrepreneur | Aspiring Professional',
  location TEXT NOT NULL DEFAULT 'Damak, Jhapa, Nepal',
  email TEXT NOT NULL DEFAULT 'yunisadhikari.tu@gmail.com',
  hero_title TEXT NOT NULL,
  hero_subtitle TEXT NOT NULL DEFAULT '',
  hero_cta_text TEXT NOT NULL DEFAULT 'Explore BBS Notes',
  profile_photo_url TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  favicon_url TEXT NOT NULL DEFAULT '',
  about_intro TEXT NOT NULL DEFAULT '',
  about_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  about_education JSONB NOT NULL DEFAULT '[]'::jsonb,
  about_experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  about_interests TEXT NOT NULL DEFAULT '',
  about_ambitions TEXT NOT NULL DEFAULT '',
  journey_milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  nav_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  theme_default TEXT NOT NULL DEFAULT 'light',
  font_heading TEXT NOT NULL DEFAULT 'Playfair Display',
  font_body TEXT NOT NULL DEFAULT 'DM Sans',
  accent_color TEXT NOT NULL DEFAULT '#1E3A5F',
  seo_title TEXT NOT NULL DEFAULT 'The Yunis — Yunis Adhikari',
  seo_description TEXT NOT NULL DEFAULT '',
  seo_og_image TEXT NOT NULL DEFAULT '',
  footer_text TEXT NOT NULL DEFAULT 'Yunis Adhikari. Damak, Jhapa, Nepal.',
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  payment_instructions TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CMS Pages
CREATE TABLE IF NOT EXISTS public.cms_pages (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. CMS Media / Gallery
CREATE TABLE IF NOT EXISTS public.cms_media (
  id SERIAL PRIMARY KEY,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  storage_path TEXT NOT NULL DEFAULT '',
  external_url TEXT NOT NULL DEFAULT '',
  is_gallery BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Everyday',
  captured_date TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cms_media_gallery ON public.cms_media (is_gallery, category);

-- 5. BBS Subjects & Chapters
CREATE TABLE IF NOT EXISTS public.cms_subjects (
  id SERIAL PRIMARY KEY,
  year TEXT NOT NULL,
  name TEXT NOT NULL,
  code TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cms_chapters (
  id SERIAL PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES public.cms_subjects(id) ON DELETE CASCADE,
  chapter_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cms_chapters_subject ON public.cms_chapters (subject_id);

-- 6. BBS Notes
CREATE TABLE IF NOT EXISTS public.cms_notes (
  id SERIAL PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES public.cms_subjects(id) ON DELETE CASCADE,
  chapter_id INTEGER REFERENCES public.cms_chapters(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  content_type TEXT NOT NULL DEFAULT 'pdf',
  body_text TEXT NOT NULL DEFAULT '',
  media_id INTEGER REFERENCES public.cms_media(id) ON DELETE SET NULL,
  external_url TEXT NOT NULL DEFAULT '',
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  price_npr INTEGER NOT NULL DEFAULT 0,
  payment_instructions TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published',
  download_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cms_notes_subject ON public.cms_notes (subject_id);
CREATE INDEX IF NOT EXISTS idx_cms_notes_status ON public.cms_notes (status);

-- 7. Premium Note Payment Requests
CREATE TABLE IF NOT EXISTS public.cms_payments (
  id SERIAL PRIMARY KEY,
  note_id INTEGER NOT NULL REFERENCES public.cms_notes(id) ON DELETE CASCADE,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  requester_phone TEXT NOT NULL DEFAULT '',
  transaction_ref TEXT NOT NULL,
  amount_npr INTEGER NOT NULL DEFAULT 0,
  proof_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT NOT NULL DEFAULT '',
  access_token TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_cms_payments_status ON public.cms_payments (status);

-- 8. Blogs
CREATE TABLE IF NOT EXISTS public.cms_blogs (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  cover_image TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Reflections',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  read_time_minutes INTEGER NOT NULL DEFAULT 4,
  language TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cms_blogs_status ON public.cms_blogs (status);

-- 9. Projects (only published + admin_approved visible publicly)
CREATE TABLE IF NOT EXISTS public.cms_projects (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Academic',
  image_url TEXT NOT NULL DEFAULT '',
  live_url TEXT NOT NULL DEFAULT '',
  repo_url TEXT NOT NULL DEFAULT '',
  year TEXT NOT NULL DEFAULT '2026',
  status TEXT NOT NULL DEFAULT 'draft',
  admin_approved BOOLEAN NOT NULL DEFAULT FALSE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Contact Messages
CREATE TABLE IF NOT EXISTS public.cms_messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Testimonials & Analytics
CREATE TABLE IF NOT EXISTS public.cms_testimonials (
  id SERIAL PRIMARY KEY,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  quote TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cms_analytics (
  id SERIAL PRIMARY KEY,
  event_type TEXT NOT NULL DEFAULT 'page_view',
  path TEXT NOT NULL,
  referrer TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security on every table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_site_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_blogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_analytics ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users read own profile" ON public.users FOR SELECT USING (id = auth.uid() OR public.is_verified_owner());
CREATE POLICY "Public read site config" ON public.cms_site_config FOR SELECT USING (TRUE);
CREATE POLICY "Owner manage site config" ON public.cms_site_config FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public read published blogs" ON public.cms_blogs FOR SELECT USING (status = 'published' OR public.is_verified_owner());
CREATE POLICY "Owner manage blogs" ON public.cms_blogs FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public read approved projects" ON public.cms_projects FOR SELECT USING ((status = 'published' AND admin_approved = TRUE) OR public.is_verified_owner());
CREATE POLICY "Owner manage projects" ON public.cms_projects FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public read gallery media" ON public.cms_media FOR SELECT USING (is_gallery = TRUE OR public.is_verified_owner());
CREATE POLICY "Owner manage media" ON public.cms_media FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public read subjects" ON public.cms_subjects FOR SELECT USING (is_published = TRUE OR public.is_verified_owner());
CREATE POLICY "Owner manage subjects" ON public.cms_subjects FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public read chapters" ON public.cms_chapters FOR SELECT USING (TRUE);
CREATE POLICY "Owner manage chapters" ON public.cms_chapters FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public read published notes metadata" ON public.cms_notes FOR SELECT USING (status = 'published' OR public.is_verified_owner());
CREATE POLICY "Owner manage notes" ON public.cms_notes FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public submit payment requests" ON public.cms_payments FOR INSERT WITH CHECK (status = 'pending');
CREATE POLICY "Owner manage payments" ON public.cms_payments FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public submit messages" ON public.cms_messages FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Owner manage messages" ON public.cms_messages FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public read published testimonials" ON public.cms_testimonials FOR SELECT USING (is_published = TRUE OR public.is_verified_owner());
CREATE POLICY "Owner manage testimonials" ON public.cms_testimonials FOR ALL USING (public.is_verified_owner());
CREATE POLICY "Public insert analytics" ON public.cms_analytics FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Owner read analytics" ON public.cms_analytics FOR SELECT USING (public.is_verified_owner());

-- Grant initial owner after first Google login (run in SQL editor with your Auth user ID):
-- UPDATE public.users SET is_owner = TRUE, is_suspended = FALSE WHERE email = 'yunisadhikari.tu@gmail.com';
