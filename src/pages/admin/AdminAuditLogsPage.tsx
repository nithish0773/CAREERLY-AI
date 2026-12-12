import { useCallback, useEffect, useState } from 'react';
import { Download, Lock, ScrollText, Search } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { exportToCsv } from '../../utils/csvExport';
import type { AuditLogRow } from '../../types/database';

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadLogs = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    setLogs((data as AuditLogRow[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filtered = logs.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.admin_email.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.target_type.toLowerCase().includes(q) ||
      (l.target_id ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Immutable Audit Logs
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Append-only security trail of administrator logins, user actions, and configuration
            changes.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            exportToCsv(
              'careerly-audit-logs',
              filtered.map((l) => ({
                id: l.id,
                admin_email: l.admin_email,
                action: l.action,
                target_type: l.target_type,
                target_id: l.target_id ?? '',
                result: l.result,
                created_at: l.created_at,
              }))
            )
          }
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
        <Lock className="h-4 w-4 shrink-0" />
        Audit logs are protected by append-only RLS policies and cannot be edited or deleted from
        the frontend.
      </div>

      <Card>
        <div className="relative max-w-sm mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by admin, action, or target..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] pl-9 pr-3 py-2 text-xs"
          />
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-10 text-center">Loading audit logs...</p>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
            <ScrollText className="h-7 w-7 text-slate-400" />
            No audit events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  <th className="py-3 pr-4">Timestamp</th>
                  <th className="py-3 pr-4">Admin</th>
                  <th className="py-3 pr-4">Action</th>
                  <th className="py-3 pr-4">Target</th>
                  <th className="py-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 pr-4 font-mono text-slate-500 whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                      {l.admin_email}
                    </td>
                    <td className="py-3 pr-4 font-mono text-emerald-400">{l.action}</td>
                    <td className="py-3 pr-4 text-slate-500">
                      {l.target_type} {l.target_id ? `(${l.target_id.slice(0, 8)})` : ''}
                    </td>
                    <td className="py-3">
                      <Badge variant={l.result === 'success' ? 'emerald' : 'rose'}>
                        {l.result}
                      </Badge>
                    </td>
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
