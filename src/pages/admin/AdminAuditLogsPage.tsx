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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Immutable Audit Logs
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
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

      <div className="flex items-center gap-2 rounded-xl border border-[#4E7A58]/30 bg-[#EAF3EC] dark:bg-emerald-500/10 px-4 py-2.5 text-xs text-[#2E5A38] dark:text-emerald-300">
        <Lock className="h-4 w-4 shrink-0" />
        Audit logs are protected by append-only RLS policies and cannot be edited or deleted from
        the frontend.
      </div>

      <Card>
        <div className="relative max-w-sm mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by admin, action, or target..."
            className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] pl-9 pr-3 py-2 text-xs focus:border-[#A49B78] focus:outline-none"
          />
        </div>

        {loading ? (
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] py-10 text-center">Loading audit logs...</p>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8] flex flex-col items-center gap-2">
            <ScrollText className="h-7 w-7 text-[#A49B78]" />
            No audit events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DFD5C5] dark:border-white/10 text-[#6E6256] dark:text-[#D3C8B8]">
                  <th className="py-3 pr-4">Timestamp</th>
                  <th className="py-3 pr-4">Admin</th>
                  <th className="py-3 pr-4">Action</th>
                  <th className="py-3 pr-4">Target</th>
                  <th className="py-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD5C5]/60 dark:divide-white/[0.06]">
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 pr-4 font-mono text-[#6E6256] dark:text-[#D3C8B8] whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[#3B3028] dark:text-[#EDE5D8]">
                      {l.admin_email}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#A49B78]">{l.action}</td>
                    <td className="py-3 pr-4 text-[#6E6256] dark:text-[#D3C8B8]">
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
