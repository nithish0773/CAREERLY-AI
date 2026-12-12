import { useCallback, useEffect, useState } from 'react';
import { ArrowUpDown, Download, Eye, Lock, Search } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { exportToCsv } from '../../utils/csvExport';

export interface DataTabConfig {
  key: string;
  label: string;
  table: string;
  columns: Array<{ key: string; label: string }>;
  hidePrivateFileUrl?: boolean;
}

interface AdminDataPageProps {
  title: string;
  subtitle: string;
  tabs: DataTabConfig[];
}

const PAGE_SIZE = 10;

export function AdminDataPage({ title, subtitle, tabs }: AdminDataPageProps) {
  const [activeTab, setActiveTab] = useState(tabs[0].key);
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [detailRow, setDetailRow] = useState<Record<string, unknown> | null>(null);

  const currentTab = tabs.find((t) => t.key === activeTab) ?? tabs[0];

  const loadRows = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase
      .from(currentTab.table)
      .select('*')
      .order('created_at', { ascending: sortAsc })
      .limit(200);
    setRows((data as Array<Record<string, unknown>>) ?? []);
    setLoading(false);
  }, [currentTab.table, sortAsc]);

  useEffect(() => {
    setPage(1);
    loadRows();
  }, [loadRows]);

  const sanitizedRows = rows.map((r) => {
    if (!currentTab.hidePrivateFileUrl) return r;
    const copy = { ...r };
    if ('file_path' in copy) {
      copy.file_path = '[Protected Private Storage Path]';
    }
    return copy;
  });

  const filtered = sanitizedRows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return JSON.stringify(r).toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            {title}
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">{subtitle}</p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => exportToCsv(`careerly-${currentTab.table}`, filtered)}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {tabs.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                t.key === activeTab
                  ? 'bg-[#A49B78] text-white border-[#A49B78]'
                  : 'border-[#DFD5C5] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#2E2620] text-[#3B3028] dark:text-[#D3C8B8] hover:bg-[#F7F3EC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {currentTab.hidePrivateFileUrl && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4E7A58]/30 bg-[#EAF3EC] dark:bg-emerald-500/10 px-4 py-2.5 text-xs text-[#2E5A38] dark:text-emerald-300">
          <Lock className="h-4 w-4 shrink-0" />
          Private resume storage paths and download URLs are masked to protect student privacy.
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search records..."
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] pl-9 pr-3 py-2 text-xs focus:border-[#A49B78] focus:outline-none"
            />
          </div>

          <Button size="sm" variant="outline" onClick={() => setSortAsc((s) => !s)}>
            <ArrowUpDown className="h-3.5 w-3.5" />
            Sort: {sortAsc ? 'Oldest' : 'Newest'}
          </Button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">Loading records...</div>
        ) : paged.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">
            No records found in {currentTab.table}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DFD5C5] dark:border-white/10 text-[#6E6256] dark:text-[#D3C8B8]">
                  {currentTab.columns.map((col) => (
                    <th key={col.key} className="py-3 pr-4 font-medium">
                      {col.label}
                    </th>
                  ))}
                  <th className="py-3 text-right font-medium">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD5C5]/60 dark:divide-white/[0.06]">
                {paged.map((row, idx) => (
                  <tr key={String(row.id ?? idx)}>
                    {currentTab.columns.map((col) => {
                      const val = row[col.key];
                      const str =
                        val === null || val === undefined
                          ? '—'
                          : Array.isArray(val)
                            ? `${val.length} items`
                            : typeof val === 'object'
                              ? JSON.stringify(val).slice(0, 40)
                              : String(val);
                      return (
                        <td key={col.key} className="py-3 pr-4 max-w-[200px] truncate text-[#3B3028] dark:text-[#EDE5D8]">
                          {col.key === 'status' ? <Badge variant="emerald">{str}</Badge> : str}
                        </td>
                      );
                    })}
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailRow(row)}
                        className="p-1.5 rounded-lg hover:bg-[#F7F3EC] dark:hover:bg-white/10 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#A49B78]" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-xs text-[#6E6256] dark:text-[#D3C8B8]">
          <span>
            {filtered.length} record{filtered.length === 1 ? '' : 's'}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="px-2 py-1.5 font-mono">
              {page} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {detailRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B3028]/55 backdrop-blur-sm p-4">
          <Card className="w-full max-w-lg max-h-[80vh] overflow-y-auto space-y-4">
            <h3 className="font-display text-base font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Record Details ({currentTab.table})
            </h3>
            <pre className="rounded-xl bg-[#3B3028] p-4 text-[11px] text-[#EDE5D8] overflow-x-auto">
              {JSON.stringify(detailRow, null, 2)}
            </pre>
            <Button size="sm" variant="outline" onClick={() => setDetailRow(null)}>
              Close
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
