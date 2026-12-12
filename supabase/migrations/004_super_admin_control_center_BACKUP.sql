-- CAREERLY AI: Phase 2.5 Super Admin Control Center Migration
-- Non-destructive migration adding:
-- 1. Profile status (active/suspended/deleted), super-admin flag, and activity tracking
-- 2. feature_flags, ai_settings, announcements, notifications, platform_settings, audit_logs
-- 3. Admin RLS policies across all application tables without weakening student/recruiter RLS

-- 1. Extend profiles table safely
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS suspended_reason TEXT,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS is_super_admin BOOLEAN NOT NULL DEFAULT FALSE;

-- Helper: check if current authenticated user is a super admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_super_admin = TRUE AND status = 'active'
  );
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- 2. Feature Flags Table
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

-- Seed core feature flags
INSERT INTO public.feature_flags (feature_key, label, description, enabled, maintenance_mode)
VALUES
  ('ai_resume_analyzer', 'AI Resume Analyzer', 'PDF resume upload, structured extraction, and ATS scoring.', TRUE, FALSE),
  ('skill_gap_analyzer', 'Skill Gap Analyzer', 'Company & role benchmarking and skill gap charts.', TRUE, FALSE),
  ('career_roadmap', 'Career Roadmap', 'Five-week personalized learning sprint and task tracking.', TRUE, FALSE),
  ('ai_mock_interview', 'AI Mock Interview', 'Interactive Technical, HR, Company, and Role mock interviews.', TRUE, FALSE),
  ('project_verification', 'Project Verification', 'Project submissions, GitHub review, and verified skill unlocking.', TRUE, FALSE),
  ('student_dashboard', 'Student Dashboard', 'Main student workspace and career progress overview.', TRUE, FALSE),
  ('recruiter_dashboard', 'Recruiter Dashboard', 'Recruiter portal for searching opted-in verified candidates.', TRUE, FALSE),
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
  model_name TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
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
  ('resume_analysis', 'Resume Analysis Engine', TRUE, 'gemini-2.5-flash', 30, 'v1.0'),
  ('skill_gap', 'Skill Gap Recommendation Engine', TRUE, 'gemini-2.5-flash', 50, 'v1.0'),
  ('roadmap_generation', '5-Week Roadmap Generator', TRUE, 'gemini-2.5-pro', 20, 'v1.0'),
  ('project_verification', 'Project Verification Evaluator', TRUE, 'gemini-2.5-pro', 30, 'v1.0'),
  ('mock_interview', 'Mock Interview Coach', TRUE, 'gemini-2.5-flash', 100, 'v1.0')
ON CONFLICT (feature_key) DO NOTHING;

-- 4. Announcements & Notifications
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'students', 'recruiters')),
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

-- 5. Platform Settings (Singleton)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_name TEXT NOT NULL DEFAULT 'CAREERLY AI',
  tagline TEXT NOT NULL DEFAULT 'Your Skills. Your Roadmap. Your Future.',
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  registration_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  support_email TEXT NOT NULL DEFAULT 'admin@careerlyai.edu',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_settings (platform_name, tagline, maintenance_mode, registration_enabled, support_email)
SELECT 'CAREERLY AI', 'Your Skills. Your Roadmap. Your Future.', FALSE, TRUE, 'admin@careerlyai.edu'
WHERE NOT EXISTS (SELECT 1 FROM public.platform_settings);

-- 6. Immutable Audit Logs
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

-- Attach updated_at triggers to new mutable tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY['feature_flags', 'ai_settings', 'announcements', 'platform_settings'])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Enable RLS on all new tables
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- feature_flags policies (publicly readable so login/register gates work; admin-only writes)
DROP POLICY IF EXISTS "Anyone can read feature flags" ON public.feature_flags;
CREATE POLICY "Anyone can read feature flags"
  ON public.feature_flags FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Admins manage feature flags" ON public.feature_flags;
CREATE POLICY "Admins manage feature flags"
  ON public.feature_flags FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- platform_settings policies (publicly readable for branding/maintenance; admin-only writes)
DROP POLICY IF EXISTS "Anyone can read platform settings" ON public.platform_settings;
CREATE POLICY "Anyone can read platform settings"
  ON public.platform_settings FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Admins manage platform settings" ON public.platform_settings;
CREATE POLICY "Admins manage platform settings"
  ON public.platform_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ai_settings policies (admin only)
DROP POLICY IF EXISTS "Admins manage ai settings" ON public.ai_settings;
CREATE POLICY "Admins manage ai settings"
  ON public.ai_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- announcements policies
DROP POLICY IF EXISTS "Authenticated users read published announcements" ON public.announcements;
CREATE POLICY "Authenticated users read published announcements"
  ON public.announcements FOR SELECT
  TO authenticated
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage announcements" ON public.announcements;
CREATE POLICY "Admins manage announcements"
  ON public.announcements FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- notifications policies
DROP POLICY IF EXISTS "Users read own or broadcast notifications" ON public.notifications;
CREATE POLICY "Users read own or broadcast notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR user_id IS NULL OR public.is_admin());

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage notifications" ON public.notifications;
CREATE POLICY "Admins manage notifications"
  ON public.notifications FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- audit_logs policies (append-only: admins can SELECT and INSERT own logs; NOBODY can UPDATE or DELETE)
DROP POLICY IF EXISTS "Admins view audit logs" ON public.audit_logs;
CREATE POLICY "Admins view audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins insert own audit logs" ON public.audit_logs;
CREATE POLICY "Admins insert own audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.is_admin() AND admin_id = auth.uid());

-- Extend Admin SELECT/UPDATE policies to remaining existing tables
DROP POLICY IF EXISTS "Admins view all skills" ON public.skills;
CREATE POLICY "Admins view all skills"
  ON public.skills FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all job roles" ON public.job_roles;
CREATE POLICY "Admins view all job roles"
  ON public.job_roles FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all skill gap analysis" ON public.skill_gap_analysis;
CREATE POLICY "Admins view all skill gap analysis"
  ON public.skill_gap_analysis FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all learning roadmaps" ON public.learning_roadmaps;
CREATE POLICY "Admins view all learning roadmaps"
  ON public.learning_roadmaps FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all roadmap tasks" ON public.roadmap_tasks;
CREATE POLICY "Admins view all roadmap tasks"
  ON public.roadmap_tasks FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all projects" ON public.projects;
CREATE POLICY "Admins view all projects"
  ON public.projects FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins update project submissions" ON public.project_submissions;
CREATE POLICY "Admins update project submissions"
  ON public.project_submissions FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins insert verified skills" ON public.verified_skills;
CREATE POLICY "Admins insert verified skills"
  ON public.verified_skills FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins view all interview questions" ON public.interview_questions;
CREATE POLICY "Admins view all interview questions"
  ON public.interview_questions FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all interview answers" ON public.interview_answers;
CREATE POLICY "Admins view all interview answers"
  ON public.interview_answers FOR SELECT USING (public.is_admin());
