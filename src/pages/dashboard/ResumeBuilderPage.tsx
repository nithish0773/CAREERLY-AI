import { useCallback, useEffect, useState } from 'react';
import { Check, Download, History, RotateCcw, Save, Sparkles, X } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';
import type {
  ResumeBuilderContent,
  ResumeRow,
  ResumeSuggestionRow,
  ResumeVersionRow,
} from '../../types/database';

const EMPTY_CONTENT: ResumeBuilderContent = {
  full_name: '',
  email: '',
  summary: '',
  education: '',
  technical_skills: [],
  soft_skills: [],
  experience: '',
  projects: [],
  certifications: [],
  achievements: [],
};

export function ResumeBuilderPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [draft, setDraft] = useState<ResumeBuilderContent>(EMPTY_CONTENT);
  const [versions, setVersions] = useState<ResumeVersionRow[]>([]);
  const [suggestions, setSuggestions] = useState<ResumeSuggestionRow[]>([]);
  const [changeNote, setChangeNote] = useState('Manual resume update');
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const loadBuilderData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [verRes, sugRes, resRes] = await Promise.all([
      supabase
        .from('resume_versions')
        .select('*')
        .eq('user_id', user.id)
        .order('version_number', { ascending: false }),
      supabase
        .from('resume_suggestions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(15),
      supabase
        .from('resumes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const verList = (verRes.data as ResumeVersionRow[]) ?? [];
    setVersions(verList);
    setSuggestions((sugRes.data as ResumeSuggestionRow[]) ?? []);

    if (verList.length > 0) {
      setDraft(verList[0].content);
    } else if (resRes.data) {
      const r = resRes.data as ResumeRow;
      setDraft({
        full_name: r.extracted_name || profile?.full_name || '',
        email: profile?.email || user.email || '',
        summary: '',
        education: r.education || '',
        technical_skills: Array.isArray(r.skills) ? r.skills : [],
        soft_skills: Array.isArray(r.soft_skills) ? r.soft_skills : [],
        experience: r.experience || '',
        projects: Array.isArray(r.projects_summary) ? r.projects_summary : [],
        certifications: Array.isArray(r.certifications) ? r.certifications : [],
        achievements: [],
      });
    } else {
      setDraft({
        ...EMPTY_CONTENT,
        full_name: profile?.full_name || '',
        email: profile?.email || user.email || '',
      });
    }
    setLoading(false);
  }, [user, profile]);

  useEffect(() => {
    loadBuilderData();
  }, [loadBuilderData]);

  const handleSaveVersion = async () => {
    if (!supabase || !user) return;
    setSaving(true);
    const nextVersion = (versions[0]?.version_number ?? 0) + 1;
    const { error } = await supabase.from('resume_versions').insert({
      user_id: user.id,
      version_number: nextVersion,
      change_summary: changeNote.trim() || `Version ${nextVersion}`,
      content: draft,
      previous_content: versions[0]?.content ?? null,
    });
    setSaving(false);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    showToast(`Saved Resume Version v${nextVersion}.`);
    await loadBuilderData();
  };

  const handleGenerateSuggestions = async () => {
    setSuggesting(true);
    try {
      const res = await invokeCareerAi<{ suggestions: ResumeSuggestionRow[] }>({
        action: 'resume_suggestions',
        content: draft,
        targetRole: profile?.target_role || 'Software Engineer',
      });
      setSuggestions((prev) => [...(res.suggestions ?? []), ...prev]);
      showToast('AI resume suggestions generated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Suggestion generation failed.', 'error');
    } finally {
      setSuggesting(false);
    }
  };

  const handleSuggestionAction = async (sug: ResumeSuggestionRow, status: 'accepted' | 'rejected') => {
    if (!supabase) return;
    await supabase.from('resume_suggestions').update({ status }).eq('id', sug.id);
    setSuggestions((prev) => prev.map((s) => (s.id === sug.id ? { ...s, status } : s)));
    if (status === 'accepted' && sug.section === 'summary') {
      setDraft((d) => ({ ...d, summary: sug.suggested_text }));
    }
    showToast(`Suggestion ${status}.`);
  };

  const handleRestore = (v: ResumeVersionRow) => {
    setDraft(v.content);
    setChangeNote(`Restored from v${v.version_number}`);
    showToast(`Loaded v${v.version_number} into editor. Click "Save New Version" to persist.`);
  };

  const handleExportPdf = () => {
    setShowPreview(true);
    setTimeout(() => window.print(), 200);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            AI Resume Builder & Version History
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Edit sections, accept AI improvements grounded in your real experience, track versions,
            and export to PDF.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" isLoading={suggesting} onClick={handleGenerateSuggestions}>
            <Sparkles className="h-4 w-4" />
            AI Suggestions
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowPreview((p) => !p)}>
            {showPreview ? 'Edit Mode' : 'Preview Template'}
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportPdf}>
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
          <Button size="sm" isLoading={saving} onClick={handleSaveVersion}>
            <Save className="h-4 w-4" />
            Save Version
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">Loading resume builder...</Card>
      ) : showPreview ? (
        <Card className="bg-white text-slate-900 p-8 sm:p-12 max-w-3xl mx-auto shadow-xl print:shadow-none print:border-none">
          <div className="border-b border-slate-300 pb-4 mb-5">
            <h2 className="font-display text-2xl font-bold text-slate-900">{draft.full_name}</h2>
            <p className="text-xs text-slate-600">{draft.email}</p>
          </div>
          {draft.summary && (
            <section className="mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Summary</h3>
              <p className="text-xs text-slate-800 leading-relaxed">{draft.summary}</p>
            </section>
          )}
          <section className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Education</h3>
            <p className="text-xs text-slate-800">{draft.education || '—'}</p>
          </section>
          <section className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Skills</h3>
            <p className="text-xs text-slate-800">
              Technical: {draft.technical_skills.join(', ') || '—'}
              {draft.soft_skills.length > 0 ? ` · Soft: ${draft.soft_skills.join(', ')}` : ''}
            </p>
          </section>
          <section className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Experience</h3>
            <p className="text-xs text-slate-800 whitespace-pre-line">{draft.experience || '—'}</p>
          </section>
          <section className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Projects</h3>
            <ul className="list-disc pl-4 text-xs text-slate-800 space-y-1">
              {draft.projects.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
          {draft.certifications.length > 0 && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Certifications
              </h3>
              <p className="text-xs text-slate-800">{draft.certifications.join(', ')}</p>
            </section>
          )}
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 print:hidden">
          <Card className="lg:col-span-7 space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Full Name</label>
                <input
                  value={draft.full_name}
                  onChange={(e) => setDraft((d) => ({ ...d, full_name: e.target.value }))}
                  className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Email</label>
                <input
                  value={draft.email}
                  onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                  className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Professional Summary</label>
              <textarea
                rows={3}
                value={draft.summary}
                onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] p-3 focus:border-[#A49B78] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Education</label>
              <input
                value={draft.education}
                onChange={(e) => setDraft((d) => ({ ...d, education: e.target.value }))}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Technical Skills (comma-separated)</label>
              <input
                value={draft.technical_skills.join(', ')}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    technical_skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  }))
                }
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Experience</label>
              <textarea
                rows={3}
                value={draft.experience}
                onChange={(e) => setDraft((d) => ({ ...d, experience: e.target.value }))}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] p-3 focus:border-[#A49B78] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Projects (one per line)</label>
              <textarea
                rows={3}
                value={draft.projects.join('\n')}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    projects: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                  }))
                }
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] p-3 focus:border-[#A49B78] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Version Change Summary</label>
              <input
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
              />
            </div>
          </Card>

          <div className="lg:col-span-5 space-y-6">
            <Card className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                AI Suggestions ({suggestions.length})
              </h2>
              {suggestions.length === 0 ? (
                <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                  Click &ldquo;AI Suggestions&rdquo; above to get tailored improvements.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto">
                  {suggestions.map((s) => (
                    <div key={s.id} className="rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-3 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <Badge variant="purple">{s.section}</Badge>
                        <Badge variant={s.status === 'accepted' ? 'emerald' : s.status === 'rejected' ? 'rose' : 'neutral'}>
                          {s.status}
                        </Badge>
                      </div>
                      <p className="text-[#3B3028] dark:text-[#EDE5D8]">{s.suggested_text}</p>
                      <p className="text-[11px] text-[#6E6256] dark:text-[#D3C8B8]">{s.reason}</p>
                      {s.status === 'pending' && (
                        <div className="flex gap-2 pt-1">
                          <Button size="sm" variant="outline" onClick={() => handleSuggestionAction(s, 'accepted')}>
                            <Check className="h-3 w-3 text-[#4E7A58]" />
                            Accept
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleSuggestionAction(s, 'rejected')}>
                            <X className="h-3 w-3 text-[#8F3232]" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] flex items-center gap-2">
                <History className="h-4 w-4 text-[#A49B78]" />
                Version History ({versions.length})
              </h2>
              {versions.length === 0 ? (
                <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">No saved versions yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                          v{v.version_number} — {v.change_summary}
                        </p>
                        <p className="text-[11px] font-mono text-[#6E6256] dark:text-[#D3C8B8]">
                          {new Date(v.created_at).toLocaleString()}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleRestore(v)}>
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
