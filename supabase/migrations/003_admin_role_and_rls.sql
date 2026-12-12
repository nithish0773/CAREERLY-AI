-- CAREERLY AI: Admin Role & RLS Migration
-- Non-destructive migration: extends profiles.role to support 'admin' and adds
-- strict SECURITY DEFINER admin RLS policies without weakening student/recruiter policies.

-- 1. Extend profiles.role check constraint to include 'admin'
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'recruiter', 'admin'));

-- 2. Secure SECURITY DEFINER helper to check admin role without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 3. Admin RLS Policies (read-only platform telemetry + controlled profile management)
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update profiles" ON public.profiles;
CREATE POLICY "Admins can update profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all resumes" ON public.resumes;
CREATE POLICY "Admins can view all resumes"
  ON public.resumes FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all project submissions" ON public.project_submissions;
CREATE POLICY "Admins can view all project submissions"
  ON public.project_submissions FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all verified skills" ON public.verified_skills;
CREATE POLICY "Admins can view all verified skills"
  ON public.verified_skills FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all mock interviews" ON public.mock_interviews;
CREATE POLICY "Admins can view all mock interviews"
  ON public.mock_interviews FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all career progress" ON public.career_progress;
CREATE POLICY "Admins can view all career progress"
  ON public.career_progress FOR SELECT
  USING (public.is_admin());
