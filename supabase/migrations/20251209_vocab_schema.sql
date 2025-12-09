-- Migration: Vocabulary schema for Vocab-AI
-- Created: 2024-12-09

-- NOTE:
-- - Using IF NOT EXISTS to make migration idempotent
-- - Schema uses public schema

-- 1. profiles - map auth.users to display info
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text,
  created_at timestamptz DEFAULT now()
);

-- 2. articles - store articles user is reading
CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title text,
  source_url text,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_articles_user_id_created_at
  ON public.articles (user_id, created_at DESC);

-- 3. vocab_terms - personalized vocabulary
CREATE TABLE IF NOT EXISTS public.vocab_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  base_form text NOT NULL,         -- normalized form: "surge"
  language_from text NOT NULL,     -- e.g., 'en'
  language_to text NOT NULL,       -- e.g., 'vi'
  notes text,
  tags text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_vocab_terms_user_base_langs
  ON public.vocab_terms (user_id, base_form, language_from, language_to);

CREATE INDEX IF NOT EXISTS idx_vocab_terms_user_created_at
  ON public.vocab_terms (user_id, created_at DESC);

-- 4. translation_events - log each translation
CREATE TABLE IF NOT EXISTS public.translation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  article_id uuid REFERENCES public.articles (id) ON DELETE SET NULL,
  vocab_term_id uuid REFERENCES public.vocab_terms (id) ON DELETE SET NULL,
  original_text text NOT NULL,
  translated_text text NOT NULL,
  context_snippet text,
  model_used text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_translation_events_user_created_at
  ON public.translation_events (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_translation_events_vocab_term
  ON public.translation_events (vocab_term_id);

-- Trigger to auto-update updated_at for vocab_terms
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_vocab_terms_set_updated_at ON public.vocab_terms;

CREATE TRIGGER trg_vocab_terms_set_updated_at
BEFORE UPDATE ON public.vocab_terms
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Row Level Security (RLS) policies
-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocab_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translation_events ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only see/edit their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Articles: users can only access their own articles
DROP POLICY IF EXISTS "Users can view own articles" ON public.articles;
CREATE POLICY "Users can view own articles" ON public.articles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own articles" ON public.articles;
CREATE POLICY "Users can insert own articles" ON public.articles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own articles" ON public.articles;
CREATE POLICY "Users can update own articles" ON public.articles
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own articles" ON public.articles;
CREATE POLICY "Users can delete own articles" ON public.articles
  FOR DELETE USING (auth.uid() = user_id);

-- Vocab terms: users can only access their own terms
DROP POLICY IF EXISTS "Users can view own vocab_terms" ON public.vocab_terms;
CREATE POLICY "Users can view own vocab_terms" ON public.vocab_terms
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own vocab_terms" ON public.vocab_terms;
CREATE POLICY "Users can insert own vocab_terms" ON public.vocab_terms
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own vocab_terms" ON public.vocab_terms;
CREATE POLICY "Users can update own vocab_terms" ON public.vocab_terms
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own vocab_terms" ON public.vocab_terms;
CREATE POLICY "Users can delete own vocab_terms" ON public.vocab_terms
  FOR DELETE USING (auth.uid() = user_id);

-- Translation events: users can only access their own events
DROP POLICY IF EXISTS "Users can view own translation_events" ON public.translation_events;
CREATE POLICY "Users can view own translation_events" ON public.translation_events
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own translation_events" ON public.translation_events;
CREATE POLICY "Users can insert own translation_events" ON public.translation_events
  FOR INSERT WITH CHECK (auth.uid() = user_id);
