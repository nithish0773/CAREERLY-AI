-- CAREERLY AI: Phase 2 Row Level Security (RLS) Policies
-- Audited for: zero RLS recursion, no role escalation, strict recruiter scoping,
-- no student self-verification, and private resume protection.

-- Helper: safely retrieve the current authenticated user's role without triggering RLS recursion
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Helper: check if current authenticated user is a recruiter
CREATE OR REPLACE FUNCTION public.is_recruiter()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'recruiter'
  );
$$;

-- Helper: check if a student opted into recruiter visibility
CREATE OR REPLACE FUNCTION public.is_student_recruiter_visible(student_uuid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = student_uuid AND role = 'student' AND recruiter_visible = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_recruiter() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_student_recruiter_visible(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_recruiter() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_student_recruiter_visible(UUID) TO authenticated;

-- Enable RLS on all 14 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_gap_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_progress ENABLE ROW LEVEL SECURITY;

-- 1. profiles
DROP POLICY IF EXISTS "Students can view own profile" ON public.profiles;
CREATE POLICY "Students can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Recruiters can view opted-in student profiles" ON public.profiles;
CREATE POLICY "Recruiters can view opted-in student profiles"
  ON public.profiles FOR SELECT
  USING (public.is_recruiter() AND role = 'student' AND recruiter_visible = TRUE);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'student');

DROP POLICY IF EXISTS "Users can update own profile without escalating role" ON public.profiles;
CREATE POLICY "Users can update own profile without escalating role"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = public.current_user_role());

-- 2. resumes (strictly private to owner — never exposed to public or recruiters)
DROP POLICY IF EXISTS "Users manage own resumes" ON public.resumes;
CREATE POLICY "Users manage own resumes"
  ON public.resumes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. skills
DROP POLICY IF EXISTS "Users manage own skills" ON public.skills;
CREATE POLICY "Users manage own skills"
  ON public.skills FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. job_roles
DROP POLICY IF EXISTS "Users manage own job roles" ON public.job_roles;
CREATE POLICY "Users manage own job roles"
  ON public.job_roles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. skill_gap_analysis
DROP POLICY IF EXISTS "Users manage own skill gap analysis" ON public.skill_gap_analysis;
CREATE POLICY "Users manage own skill gap analysis"
  ON public.skill_gap_analysis FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. learning_roadmaps
DROP POLICY IF EXISTS "Users manage own learning roadmaps" ON public.learning_roadmaps;
CREATE POLICY "Users manage own learning roadmaps"
  ON public.learning_roadmaps FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 7. roadmap_tasks
DROP POLICY IF EXISTS "Users manage own roadmap tasks" ON public.roadmap_tasks;
CREATE POLICY "Users manage own roadmap tasks"
  ON public.roadmap_tasks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 8. projects
DROP POLICY IF EXISTS "Users manage own projects" ON public.projects;
CREATE POLICY "Users manage own projects"
  ON public.projects FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 9. project_submissions (students cannot self-verify status)
DROP POLICY IF EXISTS "Students view own project submissions" ON public.project_submissions;
CREATE POLICY "Students view own project submissions"
  ON public.project_submissions FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Recruiters view verified submissions of visible students" ON public.project_submissions;
CREATE POLICY "Recruiters view verified submissions of visible students"
  ON public.project_submissions FOR SELECT
  USING (
    public.is_recruiter()
    AND status = 'verified'
    AND public.is_student_recruiter_visible(user_id)
  );

DROP POLICY IF EXISTS "Students insert pending project submissions" ON public.project_submissions;
CREATE POLICY "Students insert pending project submissions"
  ON public.project_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Students update own pending submissions without self-verifying" ON public.project_submissions;
CREATE POLICY "Students update own pending submissions without self-verifying"
  ON public.project_submissions FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- 10. verified_skills (read-only for students; cannot be self-approved)
DROP POLICY IF EXISTS "Students view own verified skills" ON public.verified_skills;
CREATE POLICY "Students view own verified skills"
  ON public.verified_skills FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Recruiters view verified skills of visible students" ON public.verified_skills;
CREATE POLICY "Recruiters view verified skills of visible students"
  ON public.verified_skills FOR SELECT
  USING (public.is_recruiter() AND public.is_student_recruiter_visible(user_id));

-- 11. mock_interviews
DROP POLICY IF EXISTS "Users manage own mock interviews" ON public.mock_interviews;
CREATE POLICY "Users manage own mock interviews"
  ON public.mock_interviews FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 12. interview_questions
DROP POLICY IF EXISTS "Users manage own interview questions" ON public.interview_questions;
CREATE POLICY "Users manage own interview questions"
  ON public.interview_questions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 13. interview_answers
DROP POLICY IF EXISTS "Users manage own interview answers" ON public.interview_answers;
CREATE POLICY "Users manage own interview answers"
  ON public.interview_answers FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 14. career_progress
DROP POLICY IF EXISTS "Students view own career progress" ON public.career_progress;
CREATE POLICY "Students view own career progress"
  ON public.career_progress FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Recruiters view career progress of visible students" ON public.career_progress;
CREATE POLICY "Recruiters view career progress of visible students"
  ON public.career_progress FOR SELECT
  USING (public.is_recruiter() AND public.is_student_recruiter_visible(user_id));
