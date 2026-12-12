import { useCallback, useEffect, useState } from 'react';
import { Database, Lock, RefreshCw } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';

const TABLE_CATALOG = [
  { name: 'profiles', desc: 'User accounts, roles (student/recruiter/admin), and account status' },
  { name: 'resumes', desc: 'Uploaded resume metadata, ATS scores, and AI analysis summaries' },
  { name: 'skills', desc: 'Extracted and user-tracked technical skills' },
  { name: 'job_roles', desc: 'Selected target companies and job role benchmarks' },
  { name: 'skill_gap_analysis', desc: 'Computed strong, basic, missing, and recommended skills' },
  { name: 'learning_roadmaps', desc: 'Personalized 5-week learning sprint headers' },
  { name: 'roadmap_tasks', desc: 'Daily roadmap tasks and completion timestamps' },
  { name: 'projects', desc: 'Weekly project assignments and verification criteria' },
  { name: 'project_submissions', desc: 'Student GitHub submissions and verification statuses' },
  { name: 'verified_skills', desc: 'Verified skill badges unlocked by approved submissions' },
  { name: 'mock_interviews', desc: 'Mock interview sessions across 4 interview modes' },
  { name: 'interview_questions', desc: 'Questions generated per mock interview session' },
  { name: 'interview_answers', desc: 'Candidate responses, AI scores, and feedback' },
  { name: 'career_progress', desc: 'Aggregated readiness, resume, skill, and interview scores' },
  { name: 'feature_flags', desc: 'Dynamic runtime toggles and maintenance flags' },
  { name: 'ai_settings', desc: 'Gemini model configuration, daily limits, and request stats' },
  { name: 'announcements', desc: 'Platform announcements and scheduled broadcasts' },
  { name: 'notifications', desc: 'User and broadcast notification records' },
  { name: 'platform_settings', desc: 'Global branding, maintenance mode, and registration settings' },
  { name: 'audit_logs', desc: 'Immutable append-only trail of administrative actions' },
];

export function AdminDatabaseOverviewPage() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [selectedTable, setSelectedTable] = useState<string>('profiles');
  const [recentRows, setRecentRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);

  const loadCounts = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const entries = await Promise.all(
      TABLE_CATALOG.map(async (t) => {
        const { count } = await supabase!.from(t.name).select('*', { count: 'exact', head: true });
        return [t.name, count ?? 0] as const;
      })
    );
    setCounts(Object.fromEntries(entries));
    setLoading(false);
  }, []);

  const loadRecent = useCallback(async (tableName: string) => {
    if (!supabase) return;
    const { data } = await supabase
      .from(tableName)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    const sanitized = ((data as Array<Record<string, unknown>>) ?? []).map((row) => {
      if (tableName === 'resumes' && 'file_path' in row) {
        return { ...row, file_path: '[Protected Private Storage Path]' };
      }
      return row;
    });
    setRecentRows(sanitized);
  }, []);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  useEffect(() => {
    loadRecent(selectedTable);
  }, [selectedTable, loadRecent]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Database Overview (Read-Only)
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Inspect PostgreSQL table record counts and recent rows safely via RLS-protected queries.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadCounts} isLoading={loading}>
          <RefreshCw className="h-4 w-4" />
          Refresh Counts
        </Button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-[#4E7A58]/30 bg-[#EAF3EC] dark:bg-emerald-500/10 px-4 py-2.5 text-xs text-[#2E5A38] dark:text-emerald-300">
        <Lock className="h-4 w-4 shrink-0" />
        Unrestricted SQL execution is intentionally disabled in the browser for security.
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 grid gap-3 sm:grid-cols-2">
          {TABLE_CATALOG.map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => setSelectedTable(t.name)}
              className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                selectedTable === t.name
                  ? 'border-[#A49B78] bg-[#A49B78]/15 dark:bg-[#A49B78]/20'
                  : 'border-[#DFD5C5] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#2E2620] hover:border-[#A49B78]/60'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs font-bold text-[#A49B78] flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5" />
                  {t.name}
                </span>
                <Badge variant="neutral">{counts[t.name] ?? 0}</Badge>
              </div>
              <p className="text-[11px] text-[#6E6256] dark:text-[#D3C8B8] line-clamp-2">{t.desc}</p>
            </button>
          ))}
        </div>

        <Card className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Recent Records: <span className="font-mono text-[#A49B78]">{selectedTable}</span>
          </h2>
          {recentRows.length === 0 ? (
            <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] py-8 text-center">
              No records available in {selectedTable}.
            </p>
          ) : (
            <pre className="rounded-xl bg-[#3B3028] p-4 text-[11px] text-[#EDE5D8] overflow-x-auto max-h-[520px]">
              {JSON.stringify(recentRows, null, 2)}
            </pre>
          )}
        </Card>
      </div>
    </div>
  );
}
