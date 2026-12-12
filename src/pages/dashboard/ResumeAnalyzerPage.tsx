import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  Edit3,
  FileText,
  FolderCode,
  GraduationCap,
  Plus,
  Save,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { AILoadingPulse } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { extractTextFromPdf } from '../../utils/pdfExtract';
import type { ResumeRow } from '../../types/database';

export function ResumeAnalyzerPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [resume, setResume] = useState<ResumeRow | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [fileError, setFileError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEducation, setEditEducation] = useState('');
  const [editExperience, setEditExperience] = useState('');
  const [editSkills, setEditSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');

  const syncEditState = (row: ResumeRow) => {
    setEditName(row.extracted_name ?? '');
    setEditEducation(row.education ?? '');
    setEditExperience(row.experience ?? '');
    setEditSkills(Array.isArray(row.skills) ? row.skills : []);
  };

  const loadLatestResume = useCallback(async () => {
    if (!supabase || !user) {
      setLoadingInitial(false);
      return;
    }
    setLoadingInitial(true);
    const { data, error } = await supabase
      .from('resumes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      const row = data as ResumeRow;
      setResume(row);
      syncEditState(row);
    }
    setLoadingInitial(false);
  }, [user]);

  useEffect(() => {
    loadLatestResume();
  }, [loadLatestResume]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError('');
    setAnalysisError('');

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFileError('Only PDF files are accepted.');
      setSelectedFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File size must be under 5 MB.');
      setSelectedFile(null);
      return;
    }

    try {
      const text = await extractTextFromPdf(file);
      if (text.length < 40) {
        setFileError(
          'Could not extract sufficient text from this PDF. Please upload a text-based PDF (not a scanned image).'
        );
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
      setExtractedText(text);
    } catch {
      setFileError('Failed to read PDF file. Please ensure it is a valid, unencrypted PDF.');
      setSelectedFile(null);
    }
  };

  const handleAnalyze = async () => {
    if (!supabase || !user || !selectedFile || !extractedText) return;
    setAnalyzing(true);
    setAnalysisError('');

    try {
      const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${user.id}/${Date.now()}_${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from('resumes')
        .upload(filePath, selectedFile, {
          contentType: 'application/pdf',
          upsert: false,
        });

      if (uploadErr) {
        throw new Error(`Storage upload failed: ${uploadErr.message}`);
      }

      const { data, error: fnErr } = await supabase.functions.invoke('analyze-resume', {
        body: {
          fileName: selectedFile.name,
          filePath,
          resumeText: extractedText,
        },
      });

      if (fnErr) {
        let detailedMsg = fnErr.message;
        const ctx = (fnErr as { context?: Response }).context;
        if (ctx && typeof ctx.json === 'function') {
          try {
            const errBody = (await ctx.json()) as { error?: string };
            if (errBody?.error) detailedMsg = errBody.error;
          } catch {
            // Keep default message if response body is not JSON
          }
        }
        throw new Error(detailedMsg);
      }
      if (data?.error) {
        throw new Error(String(data.error));
      }

      const saved = data?.resume as ResumeRow;
      setResume(saved);
      syncEditState(saved);
      setSelectedFile(null);
      setExtractedText('');
      showToast('Resume analyzed and saved with Gemini AI.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Resume analysis failed.';
      setAnalysisError(msg);
      showToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed || editSkills.includes(trimmed)) return;
    setEditSkills((prev) => [...prev, trimmed]);
    setNewSkill('');
  };

  const removeSkill = (skill: string) => {
    setEditSkills((prev) => prev.filter((s) => s !== skill));
  };

  const handleSaveEdits = async () => {
    if (!supabase || !user || !resume) return;
    setSavingEdits(true);
    try {
      const { data, error } = await supabase
        .from('resumes')
        .update({
          extracted_name: editName.trim() || null,
          education: editEducation.trim() || null,
          experience: editExperience.trim() || null,
          skills: editSkills,
        })
        .eq('id', resume.id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error) throw error;

      if (editSkills.length > 0) {
        await supabase.from('skills').upsert(
          editSkills.map((name) => ({
            user_id: user.id,
            name,
            proficiency: 70,
            category: 'basic',
            source: 'resume',
          })),
          { onConflict: 'user_id,name', ignoreDuplicates: true }
        );
      }

      const updated = data as ResumeRow;
      setResume(updated);
      syncEditState(updated);
      setIsEditing(false);
      showToast('Resume details updated in Supabase.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save edits.', 'error');
    } finally {
      setSavingEdits(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              AI Resume Analyzer
            </h1>
            <Badge variant="emerald">Gemini AI · Server-Side</Badge>
          </div>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Upload your PDF resume for private storage, Gemini AI extraction, ATS scoring, and
            editable skill records.
          </p>
        </div>

        {resume && (
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    syncEditState(resume);
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </Button>
                <Button size="sm" isLoading={savingEdits} onClick={handleSaveEdits}>
                  <Save className="h-4 w-4" />
                  Save Edits
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Edit3 className="h-4 w-4" />
                Edit Extracted Info
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Upload & ATS Score Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-1">
              Upload Resume PDF
            </h2>
            <p className="text-xs text-[#8A7E70] dark:text-[#D3C8B8] mb-4">
              Stored privately in Supabase Storage (5 MB max, PDF only).
            </p>

            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-white/[0.02] p-7 text-center hover:border-[#A49B78] transition-colors cursor-pointer">
              <Upload className="h-8 w-8 text-[#A49B78] mb-2.5" />
              <span className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8]">
                Choose a PDF resume or drag it here
              </span>
              <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8] mt-1">
                Text-based PDF only, up to 5 MB
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {fileError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#8F3232]/25 bg-[#FCECEC] dark:bg-rose-500/10 px-3.5 py-2 text-xs text-[#8F3232] dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {fileError}
              </div>
            )}

            {analysisError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#8F3232]/25 bg-[#FCECEC] dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-[#8F3232] dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </div>
            )}

            {selectedFile && !fileError && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#231D18] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#3B3028] dark:text-[#EDE5D8]">
                  <FileText className="h-4 w-4 text-[#A49B78]" />
                  <span className="font-medium">{selectedFile.name}</span>
                  <Badge variant="cyan">Text Extracted</Badge>
                </div>
                <Button size="sm" isLoading={analyzing} onClick={handleAnalyze}>
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze with Gemini AI
                </Button>
              </div>
            )}
          </div>
        </Card>

        <Card glow className="lg:col-span-5 flex flex-col justify-between">
          {analyzing ? (
            <AILoadingPulse label="Analyzing resume with Gemini AI..." />
          ) : (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                  ATS-Style Score
                </h2>
                <Badge variant={resume?.ats_score ? 'emerald' : 'neutral'}>
                  {resume ? resume.file_name : 'No Resume Yet'}
                </Badge>
              </div>
              <div className="flex items-baseline gap-2 my-3">
                <span className="font-display text-5xl font-extrabold text-[#A49B78]">
                  {resume?.ats_score ?? '—'}
                </span>
                <span className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">/ 100</span>
              </div>
              <ProgressBar value={resume?.ats_score ?? 0} color="purple" className="mb-4" />
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                {resume
                  ? 'Evaluated by Gemini AI for structure, measurable impact, and technical depth.'
                  : 'Upload a PDF resume and click "Analyze with Gemini AI" to generate your score.'}
              </p>
            </div>
          )}
        </Card>
      </div>

      {loadingInitial ? (
        <AILoadingPulse label="Loading saved resume..." />
      ) : !resume ? (
        <Card className="p-8 text-center text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          No analyzed resume found yet. Upload a PDF above to get started.
        </Card>
      ) : (
        <>
          {/* Extracted Profile Cards */}
          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <GraduationCap className="h-4.5 w-4.5 text-[#A49B78]" />
                <h3 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                  Candidate & Education
                </h3>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Full Name</label>
                  {isEditing ? (
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 text-sm focus:border-[#A49B78] focus:outline-none"
                    />
                  ) : (
                    <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8] mt-0.5">
                      {resume.extracted_name || '—'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Education</label>
                  {isEditing ? (
                    <input
                      value={editEducation}
                      onChange={(e) => setEditEducation(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 text-sm focus:border-[#A49B78] focus:outline-none"
                    />
                  ) : (
                    <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8] mt-0.5">
                      {resume.education || '—'}
                    </p>
                  )}
                </div>
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-4.5 w-4.5 text-[#A49B78]" />
                <h3 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                  Extracted Technical Skills
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {editSkills.map((skill) => (
                  <Badge key={skill} variant="purple" className="py-1 px-3">
                    {skill}
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="ml-1 hover:text-[#8F3232] cursor-pointer"
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </Badge>
                ))}
              </div>
              {isEditing && (
                <div className="mt-3 flex gap-2">
                  <input
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                    placeholder="Add skill (e.g. Docker)"
                    className="flex-1 rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-1.5 text-xs focus:border-[#A49B78] focus:outline-none"
                  />
                  <Button size="sm" variant="outline" onClick={addSkill}>
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <FolderCode className="h-4.5 w-4.5 text-[#A49B78]" />
                <h3 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                  Projects & Experience
                </h3>
              </div>
              <ul className="space-y-2 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
                {resume.projects_summary.length === 0 ? (
                  <li className="text-xs text-[#8A7E70]">No projects extracted.</li>
                ) : (
                  resume.projects_summary.map((proj) => (
                    <li key={proj} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#A49B78] shrink-0" />
                      <span>{proj}</span>
                    </li>
                  ))
                )}
              </ul>
              <div className="mt-4 pt-3 border-t border-[#DFD5C5] dark:border-white/10 flex items-center gap-2 text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                <Briefcase className="h-3.5 w-3.5 text-[#A49B78] shrink-0" />
                {isEditing ? (
                  <input
                    value={editExperience}
                    onChange={(e) => setEditExperience(e.target.value)}
                    className="w-full rounded-lg border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-2.5 py-1 text-xs focus:border-[#A49B78] focus:outline-none"
                  />
                ) : (
                  <span>{resume.experience || 'No experience summary extracted.'}</span>
                )}
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Award className="h-4.5 w-4.5 text-[#4E7A58]" />
                <h3 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                  Certifications
                </h3>
              </div>
              <ul className="space-y-2 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
                {resume.certifications.length === 0 ? (
                  <li className="text-xs text-[#8A7E70]">No certifications listed.</li>
                ) : (
                  resume.certifications.map((cert) => (
                    <li key={cert} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#4E7A58] shrink-0" />
                      <span>{cert}</span>
                    </li>
                  ))
                )}
              </ul>
            </Card>
          </div>

          {/* Feedback Grid */}
          <div className="grid gap-5 lg:grid-cols-3">
            <Card>
              <h3 className="font-display text-sm font-semibold text-[#2E5A38] dark:text-emerald-300 mb-3">Strengths</h3>
              <ul className="space-y-2 text-xs text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                {resume.strengths.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </Card>
            <Card>
              <h3 className="font-display text-sm font-semibold text-[#7A591B] dark:text-amber-300 mb-3">
                Weaknesses & Missing Skills
              </h3>
              <ul className="space-y-2 text-xs text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed mb-3">
                {resume.weaknesses.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-1.5">
                {resume.missing_skills.map((ms) => (
                  <Badge key={ms} variant="rose">
                    {ms}
                  </Badge>
                ))}
              </div>
            </Card>
            <Card>
              <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-3">
                Improvement Suggestions
              </h3>
              <ul className="space-y-2 text-xs text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                {resume.suggestions.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
