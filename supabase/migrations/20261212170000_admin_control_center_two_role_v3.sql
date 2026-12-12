-- CAREERLY AI: Audited Two-Role Admin Control Center Migration (v3)
-- Final Architecture: Exactly two profile roles ('student' and 'admin').
-- Preserves is_admin(), current_user_role(), is_recruiter(), set_updated_at(), and all existing RLS policies.
-- Removes recruiter_dashboard seed and 'recruiters' announcement audience.
-- Transactional, idempotent, and non-destructive.

BEGIN;

-- 0. Pre-flight verification of required functions, tables, and role data
DO $$
DECLARE
  missing_tbl TEXT;
  invalid_role_count INTEGER;
BEGIN
  IF to_regprocedure('public.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Required function public.is_admin() is missing. Run migration 003_admin_role_and_rls.sql first.';
  END IF;

  IF to_regprocedure('public.current_user_role()') IS NULL THEN
    RAISE EXCEPTION 'Required function public.current_user_role() is missing. Run migration 002_rls_policies.sql first.';
  END IF;

  IF to_regprocedure('public.is_recruiter()') IS NULL THEN
    RAISE EXCEPTION 'Required function public.is_recruiter() is missing. Run migration 002_rls_policies.sql first.';
  END IF;

  IF to_regprocedure('public.set_updated_at()') IS NULL THEN
    RAISE EXCEPTION 'Required function public.set_updated_at() is missing. Run migration 001_initial_schema.sql first.';
  END IF;

  FOR missing_tbl IN
    SELECT t FROM unnest(ARRAY[
      'profiles', 'skills', 'job_roles', 'skill_gap_analysis',
      'learning_roadmaps', 'roadmap_tasks', 'projects', 'project_submissions',
      'verified_skills', 'interview_questions', 'interview_answers'
    ]) AS t
    WHERE to_regclass(format('public.%I', t)) IS NULL
  LOOP
    RAISE EXCEPTION 'Required base table public.% is missing. Run migrations 001-003 first.', missing_tbl;
  END LOOP;

  -- Ensure no existing profile has NULL or a role outside ('student', 'admin') before narrowing constraint
  SELECT COUNT(*) INTO invalid_role_count
  FROM public.profiles
  WHERE role IS NULL OR role NOT IN ('student', 'admin');

  IF invalid_role_count > 0 THEN
    RAISE EXCEPTION 'Found % profile(s) with a role outside (''student'', ''admin''). Resolve manually before narrowing profiles_role_check.', invalid_role_count;
  END IF;
END $$;

-- 1. Safely enforce two-role profiles_role_check ('student', 'admin') and add status/activity columns
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'admin'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS suspended_reason TEXT,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_status_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_status_check CHECK (status IN ('active', 'suspended', 'deleted'));
  END IF;
END $$;

-- 2. Feature Flags Table (recruiter_dashboard excluded)
CREATE TABLE IF NOT EXISTS public.feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  description TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.feature_flags (feature_key, label, description, enabled, maintenance_mode)
VALUES
  ('ai_resume_analyzer', 'AI Resume Analyzer', 'PDF resume upload, structured extraction, and ATS scoring.', TRUE, FALSE),
  ('skill_gap_analyzer', 'Skill Gap Analyzer', 'Company & role benchmarking and skill gap charts.', TRUE, FALSE),
  ('career_roadmap', 'Career Roadmap', 'Five-week personalized learning sprint and task tracking.', TRUE, FALSE),
  ('ai_mock_interview', 'AI Mock Interview', 'Interactive Technical, HR, Company, and Role mock interviews.', TRUE, FALSE),
  ('project_verification', 'Project Verification', 'Project submissions, GitHub review, and verified skill unlocking.', TRUE, FALSE),
  ('student_dashboard', 'Student Dashboard', 'Main student workspace and career progress overview.', TRUE, FALSE),
  ('google_login', 'Google Login', 'Google OAuth sign-in and registration on auth pages.', TRUE, FALSE),
  ('email_registration', 'Email Registration', 'New student registration via email and password.', TRUE, FALSE),
  ('notifications', 'Notifications', 'Platform announcements and student notification center.', TRUE, FALSE)
ON CONFLICT (feature_key) DO NOTHING;

-- 3. AI Management Settings Table
CREATE TABLE IF NOT EXISTS public.ai_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  model_name TEXT NOT NULL DEFAULT 'gemini-3.8-flash',
  daily_limit INTEGER NOT NULL DEFAULT 50 CHECK (daily_limit >= 0),
  prompt_version TEXT NOT NULL DEFAULT 'v1.0',
  total_requests INTEGER NOT NULL DEFAULT 0 CHECK (total_requests >= 0),
  total_errors INTEGER NOT NULL DEFAULT 0 CHECK (total_errors >= 0),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.ai_settings (feature_key, label, enabled, model_name, daily_limit, prompt_version)
VALUES
  ('resume_analysis', 'Resume Analysis Engine', TRUE, 'gemini-3.8-flash', 30, 'v1.0'),
  ('skill_gap', 'Skill Gap Recommendation Engine', TRUE, 'gemini-3.8-flash', 50, 'v1.0'),
  ('roadmap_generation', '5-Week Roadmap Generator', TRUE, 'gemini-3.8-flash', 20, 'v1.0'),
  ('project_verification', 'Project Verification Evaluator', TRUE, 'gemini-3.8-flash', 30, 'v1.0'),
  ('mock_interview', 'Mock Interview Coach', TRUE, 'gemini-3.8-flash', 100, 'v1.0')
ON CONFLICT (feature_key) DO NOTHING;

-- 4. Announcements & Notifications (target_audience restricted to 'all' and 'students')
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'students')),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'scheduled')),
  scheduled_for TIMESTAMPTZ,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  announcement_id UUID REFERENCES public.announcements(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

-- SECURITY INVOKER trigger: students can only mark their own notifications as read
CREATE OR REPLACE FUNCTION public.restrict_student_notification_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF OLD.user_id IS NULL OR OLD.user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Broadcast or other users notifications cannot be modified by students';
    END IF;
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.announcement_id IS DISTINCT FROM OLD.announcement_id
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.message IS DISTINCT FROM OLD.message
       OR NEW.created_by IS DISTINCT FROM OLD.created_by
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Students may only update is_read on their own notifications';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_restrict_student_notification_update'
      AND tgrelid = 'public.notifications'::regclass
  ) THEN
    CREATE TRIGGER trg_restrict_student_notification_update
      BEFORE UPDATE ON public.notifications
      FOR EACH ROW
      EXECUTE FUNCTION public.restrict_student_notification_update();
  END IF;
END $$;

-- 5. Platform Settings (Compatible Singleton Design)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key BOOLEAN NOT NULL DEFAULT TRUE,
  platform_name TEXT NOT NULL DEFAULT 'CAREERLY AI',
  tagline TEXT NOT NULL DEFAULT 'Your Skills. Your Roadmap. Your Future.',
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  registration_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  support_email TEXT NOT NULL DEFAULT 'admin@careerlyai.edu',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
DECLARE
  row_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO row_count FROM public.platform_settings;
  IF row_count > 1 THEN
    RAISE EXCEPTION 'public.platform_settings has % rows; singleton enforcement aborted without deleting data. Resolve duplicates manually.', row_count;
  END IF;

  ALTER TABLE public.platform_settings
    ADD COLUMN IF NOT EXISTS singleton_key BOOLEAN NOT NULL DEFAULT TRUE;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'platform_settings_singleton_key_check'
      AND conrelid = 'public.platform_settings'::regclass
  ) THEN
    ALTER TABLE public.platform_settings
      ADD CONSTRAINT platform_settings_singleton_key_check CHECK (singleton_key = TRUE);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'platform_settings_singleton_key_key'
      AND conrelid = 'public.platform_settings'::regclass
  ) THEN
    ALTER TABLE public.platform_settings
      ADD CONSTRAINT platform_settings_singleton_key_key UNIQUE (singleton_key);
  END IF;
END $$;

INSERT INTO public.platform_settings (singleton_key, platform_name, tagline, maintenance_mode, registration_enabled, support_email)
VALUES (TRUE, 'CAREERLY AI', 'Your Skills. Your Roadmap. Your Future.', FALSE, TRUE, 'admin@careerlyai.edu')
ON CONFLICT (singleton_key) DO NOTHING;

-- 6. Immutable Append-Only Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  result TEXT NOT NULL DEFAULT 'success' CHECK (result IN ('success', 'failure')),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_id ON public.audit_logs(admin_id);

-- Explicit privileges: revoke UPDATE/DELETE on audit_logs from PUBLIC, anon, authenticated.
-- Note: Client-side admin INSERTs are constrained to admin_id = auth.uid(); server-side Edge Functions
-- use service_role for privileged operations. Students have zero access to audit_logs.
REVOKE ALL ON public.audit_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

-- Feature flags remain readable for pre-login auth gates (google_login, email_registration)
REVOKE ALL ON public.feature_flags FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.feature_flags TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.feature_flags TO authenticated;

-- Platform settings restricted to authenticated admins (no anon access)
REVOKE ALL ON public.platform_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.platform_settings TO authenticated;

REVOKE ALL ON
  public.ai_settings,
  public.announcements,
  public.notifications
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.ai_settings,
  public.announcements,
  public.notifications
TO authenticated;

-- 7. Reuse existing public.set_updated_at() safely
DO $$
DECLARE
  tbl TEXT;
  trg_name TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY['feature_flags', 'ai_settings', 'announcements', 'platform_settings'])
  LOOP
    trg_name := format('trg_%s_updated_at', tbl);
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger
      WHERE tgname = trg_name
        AND tgrelid = format('public.%I', tbl)::regclass
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
        trg_name, tbl
      );
    END IF;
  END LOOP;
END $$;

-- 8. Enable RLS on all new tables
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 9. Create RLS Policies safely (only if missing; never drop existing policies)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'feature_flags' AND policyname = 'Anyone can read feature flags') THEN
    CREATE POLICY "Anyone can read feature flags" ON public.feature_flags FOR SELECT USING (TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'feature_flags' AND policyname = 'Admins manage feature flags') THEN
    CREATE POLICY "Admins manage feature flags" ON public.feature_flags FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'platform_settings' AND policyname = 'Admins read platform settings') THEN
    CREATE POLICY "Admins read platform settings" ON public.platform_settings FOR SELECT TO authenticated USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'platform_settings' AND policyname = 'Admins manage platform settings') THEN
    CREATE POLICY "Admins manage platform settings" ON public.platform_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'ai_settings' AND policyname = 'Admins manage ai settings') THEN
    CREATE POLICY "Admins manage ai settings" ON public.ai_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'announcements' AND policyname = 'Authenticated users read published announcements') THEN
    CREATE POLICY "Authenticated users read published announcements" ON public.announcements FOR SELECT TO authenticated USING (status = 'published' OR public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'announcements' AND policyname = 'Admins manage announcements') THEN
    CREATE POLICY "Admins manage announcements" ON public.announcements FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'notifications' AND policyname = 'Users read own or broadcast notifications') THEN
    CREATE POLICY "Users read own or broadcast notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid() OR user_id IS NULL OR public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'notifications' AND policyname = 'Users mark own notifications read') THEN
    CREATE POLICY "Users mark own notifications read" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'notifications' AND policyname = 'Admins manage notifications') THEN
    CREATE POLICY "Admins manage notifications" ON public.notifications FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'audit_logs' AND policyname = 'Admins view audit logs') THEN
    CREATE POLICY "Admins view audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'audit_logs' AND policyname = 'Admins insert own audit logs') THEN
    CREATE POLICY "Admins insert own audit logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (public.is_admin() AND admin_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'skills' AND policyname = 'Admins view all skills') THEN
    CREATE POLICY "Admins view all skills" ON public.skills FOR SELECT USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'job_roles' AND policyname = 'Admins view all job roles') THEN
    CREATE POLICY "Admins view all job roles" ON public.job_roles FOR SELECT USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'skill_gap_analysis' AND policyname = 'Admins view all skill gap analysis') THEN
    CREATE POLICY "Admins view all skill gap analysis" ON public.skill_gap_analysis FOR SELECT USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'learning_roadmaps' AND policyname = 'Admins view all learning roadmaps') THEN
    CREATE POLICY "Admins view all learning roadmaps" ON public.learning_roadmaps FOR SELECT USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'roadmap_tasks' AND policyname = 'Admins view all roadmap tasks') THEN
    CREATE POLICY "Admins view all roadmap tasks" ON public.roadmap_tasks FOR SELECT USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'Admins view all projects') THEN
    CREATE POLICY "Admins view all projects" ON public.projects FOR SELECT USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'project_submissions' AND policyname = 'Admins update project submissions') THEN
    CREATE POLICY "Admins update project submissions" ON public.project_submissions FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'verified_skills' AND policyname = 'Admins insert verified skills') THEN
    CREATE POLICY "Admins insert verified skills" ON public.verified_skills FOR INSERT WITH CHECK (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'interview_questions' AND policyname = 'Admins view all interview questions') THEN
    CREATE POLICY "Admins view all interview questions" ON public.interview_questions FOR SELECT USING (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'interview_answers' AND policyname = 'Admins view all interview answers') THEN
    CREATE POLICY "Admins view all interview answers" ON public.interview_answers FOR SELECT USING (public.is_admin());
  END IF;
END $$;

COMMIT;
