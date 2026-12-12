-- CAREERLY AI: Phase 3 Module 1 — Private Resume Storage & Resume Skills Column

-- 1. Add extracted skills JSONB column to public.resumes if missing
ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. Create private Storage bucket for student PDF resumes (5 MB limit, PDF only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('resumes', 'resumes', FALSE, 5242880, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
SET public = FALSE,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['application/pdf'];

-- 3. Storage RLS policies: students can only access files inside their own user_id folder
DROP POLICY IF EXISTS "Students can upload own resume PDFs" ON storage.objects;
CREATE POLICY "Students can upload own resume PDFs"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Students can view own resume PDFs" ON storage.objects;
CREATE POLICY "Students can view own resume PDFs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Students can update own resume PDFs" ON storage.objects;
CREATE POLICY "Students can update own resume PDFs"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Students can delete own resume PDFs" ON storage.objects;
CREATE POLICY "Students can delete own resume PDFs"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
