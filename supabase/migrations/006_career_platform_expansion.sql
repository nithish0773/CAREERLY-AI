-- CAREERLY AI: Phase 4 Career Platform Expansion Migration (Security-Hardened)
-- Non-destructive migration adding tables and columns for:
-- Job Recommendations, Unified Skill Gap, 5-Week Roadmap Weeks & Assessments,
-- Persistent Skill Evidence, Resume-Based & Live Camera Interviews, and Resume Builder Versions.

-- 1. Extend existing tables safely
ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS soft_skills JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.skills
  ADD COLUMN IF NOT EXISTS target_proficiency INTEGER NOT NULL DEFAULT 80 CHECK (target_proficiency BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS improvement_pct INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_assessed_at TIMESTAMPTZ;

ALTER TABLE public.skill_gap_analysis
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  ADD COLUMN IF NOT EXISTS role_title TEXT,
  ADD COLUMN IF NOT EXISTS partial_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS required_technical_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS required_soft_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS benchmark_source TEXT NOT NULL DEFAULT 'estimated';

ALTER TABLE public.mock_interviews
  DROP CONSTRAINT IF EXISTS mock_interviews_interview_type_check;

ALTER TABLE public.mock_interviews
  ADD CONSTRAINT mock_interviews_interview_type_check
  CHECK (interview_type IN ('technical', 'hr', 'company_specific', 'role_specific', 'project_based', 'behavioral', 'situational'));

ALTER TABLE public.mock_interviews
  ADD COLUMN IF NOT EXISTS is_live_camera BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS feedback_summary TEXT;

ALTER TABLE public.interview_answers
  ADD COLUMN IF NOT EXISTS rubric_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS weaknesses JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS suggestions JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. Career Preferences
CREATE TABLE IF NOT EXISTS public.career_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_industry TEXT,
  preferred_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_companies JSONB NOT NULL DEFAULT '[]'::jsonb,
  experience_level TEXT NOT NULL DEFAULT 'entry_level',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Job Recommendations
CREATE TABLE IF NOT EXISTS public.job_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  job_role TEXT NOT NULL,
  match_percentage INTEGER NOT NULL CHECK (match_percentage BETWEEN 0 AND 100),
  available_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  resume_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  reasoning TEXT NOT NULL,
  next_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Roadmap Weeks (structured weekly objectives, lessons, mini projects)
CREATE TABLE IF NOT EXISTS public.roadmap_weeks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.learning_roadmaps(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 5),
  title TEXT NOT NULL,
  objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  daily_classes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_lesson TEXT NOT NULL,
  topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  coding_assignments JSONB NOT NULL DEFAULT '[]'::jsonb,
  resources JSONB NOT NULL DEFAULT '[]'::jsonb,
  mini_project TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (roadmap_id, week_number)
);

-- 5. Weekly Assessments & Attempts
CREATE TABLE IF NOT EXISTS public.weekly_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.learning_roadmaps(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 5),
  title TEXT NOT NULL,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.weekly_assessments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  evaluations JSONB NOT NULL DEFAULT '[]'::jsonb,
  weak_areas JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Persistent Skill Evidence
CREATE TABLE IF NOT EXISTS public.skill_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  evidence_type TEXT NOT NULL CHECK (evidence_type IN ('resume', 'assessment', 'project', 'interview')),
  score INTEGER CHECK (score IS NULL OR (score BETWEEN 0 AND 100)),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. AI Resume Builder Versions & Suggestions
CREATE TABLE IF NOT EXISTS public.resume_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  change_summary TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  previous_content JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safely verify no duplicate (user_id, version_number) rows exist before adding UNIQUE constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_resume_versions_user_version'
      AND conrelid = 'public.resume_versions'::regclass
  ) THEN
    IF EXISTS (
      SELECT 1
      FROM public.resume_versions
      GROUP BY user_id, version_number
      HAVING COUNT(*) > 1
    ) THEN
      RAISE EXCEPTION 'Duplicate (user_id, version_number) records exist in public.resume_versions. Resolve manually before applying unique constraint.';
    END IF;

    ALTER TABLE public.resume_versions
      ADD CONSTRAINT uq_resume_versions_user_version UNIQUE (user_id, version_number);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.resume_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  original_text TEXT,
  suggested_text TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes (primary + foreign key indexes)
CREATE INDEX IF NOT EXISTS idx_job_recommendations_user_id ON public.job_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_job_recommendations_resume_id ON public.job_recommendations(resume_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_weeks_roadmap_id ON public.roadmap_weeks(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_weeks_user_id ON public.roadmap_weeks(user_id);
CREATE INDEX IF NOT EXISTS idx_weekly_assessments_user_id ON public.weekly_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_weekly_assessments_roadmap_id ON public.weekly_assessments(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_id ON public.assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_assessment_id ON public.assessment_attempts(assessment_id);
CREATE INDEX IF NOT EXISTS idx_skill_evidence_user_id ON public.skill_evidence(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_versions_user_id ON public.resume_versions(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_suggestions_user_id ON public.resume_suggestions(user_id);

-- Triggers for updated_at
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'career_preferences', 'job_recommendations', 'roadmap_weeks',
      'weekly_assessments', 'resume_suggestions'
    ])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Trigger-enforced parent ownership validation for assessment_attempts (defense-in-depth)
CREATE OR REPLACE FUNCTION public.validate_assessment_attempt_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.weekly_assessments wa
    WHERE wa.id = NEW.assessment_id
      AND wa.user_id = NEW.user_id
  ) THEN
    RAISE EXCEPTION 'assessment_id does not belong to user_id';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_assessment_attempt_owner ON public.assessment_attempts;
CREATE TRIGGER trg_validate_assessment_attempt_owner
  BEFORE INSERT OR UPDATE ON public.assessment_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_assessment_attempt_owner();

-- Enable RLS on all 8 new tables
ALTER TABLE public.career_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_suggestions ENABLE ROW LEVEL SECURITY;

-- 1. User-editable tables (owner FOR ALL + admin SELECT)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'career_preferences', 'job_recommendations', 'resume_versions', 'resume_suggestions'
    ])
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Users manage own %s" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Users manage own %s" ON public.%I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl, tbl
    );
    EXECUTE format('DROP POLICY IF EXISTS "Admins view all %s" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Admins view all %s" ON public.%I FOR SELECT USING (public.is_admin());',
      tbl, tbl
    );
  END LOOP;
END $$;

-- 2. roadmap_weeks (owner FOR ALL with parent learning_roadmaps ownership check + admin SELECT)
DROP POLICY IF EXISTS "Users manage own roadmap_weeks" ON public.roadmap_weeks;
CREATE POLICY "Users manage own roadmap_weeks"
  ON public.roadmap_weeks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.learning_roadmaps r
      WHERE r.id = roadmap_id AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins view all roadmap_weeks" ON public.roadmap_weeks;
CREATE POLICY "Admins view all roadmap_weeks"
  ON public.roadmap_weeks FOR SELECT
  USING (public.is_admin());

-- 3. weekly_assessments (owner FOR ALL with parent learning_roadmaps ownership check + admin SELECT)
DROP POLICY IF EXISTS "Users manage own weekly_assessments" ON public.weekly_assessments;
CREATE POLICY "Users manage own weekly_assessments"
  ON public.weekly_assessments FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.learning_roadmaps r
      WHERE r.id = roadmap_id AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins view all weekly_assessments" ON public.weekly_assessments;
CREATE POLICY "Admins view all weekly_assessments"
  ON public.weekly_assessments FOR SELECT
  USING (public.is_admin());

-- 4. assessment_attempts (read-only for students; only service-role Edge Functions insert graded attempts)
DROP POLICY IF EXISTS "Users manage own assessment_attempts" ON public.assessment_attempts;
DROP POLICY IF EXISTS "Students view own assessment_attempts" ON public.assessment_attempts;
CREATE POLICY "Students view own assessment_attempts"
  ON public.assessment_attempts FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all assessment_attempts" ON public.assessment_attempts;
CREATE POLICY "Admins view all assessment_attempts"
  ON public.assessment_attempts FOR SELECT
  USING (public.is_admin());

-- 5. skill_evidence (read-only for students; only service-role Edge Functions record verified evidence)
DROP POLICY IF EXISTS "Users manage own skill_evidence" ON public.skill_evidence;
DROP POLICY IF EXISTS "Students view own skill_evidence" ON public.skill_evidence;
CREATE POLICY "Students view own skill_evidence"
  ON public.skill_evidence FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all skill_evidence" ON public.skill_evidence;
CREATE POLICY "Admins view all skill_evidence"
  ON public.skill_evidence FOR SELECT
  USING (public.is_admin());
