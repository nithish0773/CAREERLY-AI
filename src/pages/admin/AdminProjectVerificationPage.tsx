import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FolderCheck, RotateCcw, XCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { recordAuditLog } from '../../utils/adminAudit';
import type { ProjectSubmissionRow } from '../../types/database';

export function AdminProjectVerificationPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [submissions, setSubmissions] = useState<ProjectSubmissionRow[]>([]);
  const [selected, setSelected] = useState<ProjectSubmissionRow | null>(null);
  const [remarks, setRemarks] = useState('');
  const [skillsToVerify, setSkillsToVerify] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified' | 'needs_revision'>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSubmissions = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('project_submissions')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) showToast(error.message, 'error');
    else setSubmissions((data as ProjectSubmissionRow[]) ?? []);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const handleDecision = async (
    nextStatus: 'verified' | 'needs_revision',
    auditAction?: string
  ) => {
    if (!selected || !supabase || !user || !profile) return;
    setSaving(true);

    const { error } = await supabase
      .from('project_submissions')
      .update({
        status: nextStatus,
        ai_feedback: remarks.trim() || selected.ai_feedback,
      })
      .eq('id', selected.id);

    if (error) {
      setSaving(false);
      showToast(error.message, 'error');
      return;
    }

    if (nextStatus === 'verified' && skillsToVerify.trim()) {
      const skillNames = skillsToVerify
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const skillName of skillNames) {
        await supabase.from('verified_skills').upsert(
          {
            user_id: selected.user_id,
            skill_name: skillName,
            project_submission_id: selected.id,
            verified_by: `admin:${profile.email}`,
          },
          { onConflict: 'user_id,skill_name' }
        );
      }
    }

    await recordAuditLog({
      adminId: user.id,
      adminEmail: profile.email,
      action: auditAction ?? `project.${nextStatus}`,
      targetType: 'project_submission',
      targetId: selected.id,
      details: { remarks, skillsToVerify },
    });

    setSaving(false);
    showToast(`Submission marked as ${nextStatus}.`);
    setSelected(null);
    setRemarks('');
    setSkillsToVerify('');
    await loadSubmissions();
  };

  const filtered = submissions.filter((s) => statusFilter === 'all' || s.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Project Verification Queue
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Review student submissions, approve verified skills, or request resubmission.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs"
        >
          <option value="all">All Submissions</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="needs_revision">Needs Revision</option>
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6 space-y-3">
          {loading ? (
            <p className="text-xs text-slate-500 py-8 text-center">Loading submissions...</p>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No project submissions match the current filter.
            </p>
          ) : (
            filtered.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setSelected(sub);
                  setRemarks(sub.ai_feedback ?? '');
                }}
                className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  selected?.id === sub.id
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-xs text-slate-500">ID: {sub.id.slice(0, 8)}</span>
                  <Badge
                    variant={
                      sub.status === 'verified'
                        ? 'emerald'
                        : sub.status === 'needs_revision'
                          ? 'amber'
                          : 'neutral'
                    }
                  >
                    {sub.status}
                  </Badge>
                </div>
                <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                  {sub.github_url}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Submitted {new Date(sub.created_at).toLocaleString()}
                </p>
              </button>
            ))
          )}
        </Card>

        <Card className="lg:col-span-6">
          {!selected ? (
            <div className="py-16 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
              <FolderCheck className="h-8 w-8 text-emerald-400/50" />
              Select a submission to inspect evidence and record a verification decision.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Submission Review
                </h2>
                <Badge variant="cyan">{selected.status}</Badge>
              </div>

              <a
                href={selected.github_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline"
              >
                {selected.github_url}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <div>
                <label className="block text-xs font-medium mb-1">Verification Remarks</label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter evaluation remarks or missing requirements..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] p-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Skills to Mark Verified (comma-separated, on approval)
                </label>
                <input
                  value={skillsToVerify}
                  onChange={(e) => setSkillsToVerify(e.target.value)}
                  placeholder="e.g. React, TypeScript, PostgreSQL"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  size="sm"
                  isLoading={saving}
                  onClick={() => handleDecision('verified')}
                  className="from-emerald-600 to-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve & Verify
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  isLoading={saving}
                  onClick={() => handleDecision('needs_revision')}
                >
                  <RotateCcw className="h-4 w-4 text-amber-400" />
                  Request Resubmission
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  isLoading={saving}
                  onClick={() => handleDecision('needs_revision', 'project.rejected')}
                >
                  <XCircle className="h-4 w-4 text-rose-400" />
                  Reject
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
