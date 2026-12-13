-- CAREERLY AI: 5-Week Progressive LMS, Dynamic Readiness History & Course Certificates
-- Non-destructive migration preserving all existing student records and auth.

-- 1. Extend learning_roadmaps with progressive week locking
ALTER TABLE public.learning_roadmaps
  ADD COLUMN IF NOT EXISTS unlocked_week INTEGER NOT NULL DEFAULT 1 CHECK (unlocked_week BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS completed_weeks INTEGER[] NOT NULL DEFAULT '{}'::integer[],
  ADD COLUMN IF NOT EXISTS is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 2. Extend career_progress with readiness trend tracking
ALTER TABLE public.career_progress
  ADD COLUMN IF NOT EXISTS previous_readiness_score INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS readiness_history JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 3. Course Completion Certificates
CREATE TABLE IF NOT EXISTS public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  roadmap_id UUID REFERENCES public.learning_roadmaps(id) ON DELETE SET NULL,
  certificate_code TEXT NOT NULL UNIQUE,
  student_name TEXT NOT NULL,
  course_title TEXT NOT NULL,
  readiness_score INTEGER NOT NULL DEFAULT 0,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON public.certificates(user_id);

ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own certificates" ON public.certificates;
CREATE POLICY "Students view own certificates"
  ON public.certificates FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all certificates" ON public.certificates;
CREATE POLICY "Admins view all certificates"
  ON public.certificates FOR SELECT
  USING (public.is_admin());

-- 4. Gemini AI Response Cache (server-side only via service role)
CREATE TABLE IF NOT EXISTS public.ai_response_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  cache_key TEXT NOT NULL,
  response_json JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, action, cache_key)
);

CREATE INDEX IF NOT EXISTS idx_ai_response_cache_lookup
  ON public.ai_response_cache(user_id, action, cache_key);

ALTER TABLE public.ai_response_cache ENABLE ROW LEVEL SECURITY;
