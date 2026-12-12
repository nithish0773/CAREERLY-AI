import { useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { exportToCsv } from '../../utils/csvExport';

const REPORT_TYPES = [
  { key: 'users', label: 'Registered Users Report', table: 'profiles', select: 'id,full_name,email,role,status,target_role,created_at' },
  { key: 'activity', label: 'Student Activity Report', table: 'career_progress', select: '*' },
  { key: 'resumes', label: 'Resume Analysis Report', table: 'resumes', select: 'id,user_id,file_name,ats_score,created_at' },
  { key: 'skills', label: 'Skill Development Report', table: 'skills', select: 'id,user_id,name,proficiency,category,source,created_at' },
  { key: 'interviews', label: 'Mock Interviews Report', table: 'mock_interviews', select: '*' },
  { key: 'projects', label: 'Project Verification Report', table: 'project_submissions', select: 'id,user_id,project_id,github_url,status,created_at' },
  { key: 'ai', label: 'AI Usage Report', table: 'ai_settings', select: '*' },
  { key: 'growth', label: 'Platform Growth Report', table: 'learning_roadmaps', select: '*' },
];

export function AdminReportsPage() {
  const { showToast } = useToast();
  const [selectedKey, setSelectedKey] = useState('users');
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(false);

  const activeReport = REPORT_TYPES.find((r) => r.key === selectedKey) ?? REPORT_TYPES[0];

  const handleGenerate = async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from(activeReport.table)
      .select(activeReport.select)
      .limit(500);
    setLoading(false);

    if (error) {
      showToast(error.message, 'error');
      return;
    }
    const result = (data as unknown as Array<Record<string, unknown>>) ?? [];
    setRows(result);
    showToast(`Generated ${activeReport.label} (${result.length} rows).`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Reports & Exports
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Generate live Supabase reports, export CSVs, or print formatted views.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={rows.length === 0}
            onClick={() => exportToCsv(`careerly-report-${activeReport.key}`, rows)}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Report
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {REPORT_TYPES.map((rep) => (
          <button
            key={rep.key}
            type="button"
            onClick={() => {
              setSelectedKey(rep.key);
              setRows([]);
            }}
            className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
              rep.key === selectedKey
                ? 'border-[#A49B78] bg-[#A49B78]/15 dark:bg-[#A49B78]/20'
                : 'border-[#DFD5C5] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#2E2620] hover:border-[#A49B78]/60'
            }`}
          >
            <BarChart3 className="h-4 w-4 text-[#A49B78] mb-2" />
            <p className="text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">{rep.label}</p>
            <p className="font-mono text-[11px] text-[#6E6256] dark:text-[#D3C8B8] mt-0.5">{rep.table}</p>
          </button>
        ))}
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
            {activeReport.label}
          </h2>
          <Button size="sm" isLoading={loading} onClick={handleGenerate}>
            Generate Report
          </Button>
        </div>

        {rows.length === 0 ? (
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] py-8 text-center">
            Click &ldquo;Generate Report&rdquo; to query live records from {activeReport.table}.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DFD5C5] dark:border-white/10 text-[#6E6256] dark:text-[#D3C8B8]">
                  {Object.keys(rows[0]).map((col) => (
                    <th key={col} className="py-2 pr-4 font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD5C5]/60 dark:divide-white/[0.06]">
                {rows.map((r, i) => (
                  <tr key={i}>
                    {Object.keys(rows[0]).map((col) => (
                      <td key={col} className="py-2 pr-4 max-w-[180px] truncate">
                        {String(r[col] ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
