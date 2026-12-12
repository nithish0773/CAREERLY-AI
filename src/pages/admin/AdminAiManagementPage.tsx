import { useCallback, useEffect, useState } from 'react';
import { Bot, Save, ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { recordAuditLog } from '../../utils/adminAudit';
import type { AiSettingRow } from '../../types/database';

export function AdminAiManagementPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<AiSettingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadAiSettings = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.from('ai_settings').select('*').order('label');
    if (error) showToast(error.message, 'error');
    else setItems((data as AiSettingRow[]) ?? []);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadAiSettings();
  }, [loadAiSettings]);

  const updateLocal = (id: string, patch: Partial<AiSettingRow>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleSave = async (row: AiSettingRow) => {
    if (!supabase || !user || !profile) return;
    setSavingId(row.id);
    const { error } = await supabase
      .from('ai_settings')
      .update({
        enabled: row.enabled,
        model_name: row.model_name,
        daily_limit: row.daily_limit,
        prompt_version: row.prompt_version,
        updated_by: user.id,
      })
      .eq('id', row.id);

    setSavingId(null);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    await recordAuditLog({
      adminId: user.id,
      adminEmail: profile.email,
      action: 'ai_setting.update',
      targetType: 'ai_settings',
      targetId: row.feature_key,
      details: { enabled: row.enabled, model: row.model_name, daily_limit: row.daily_limit },
    });
    showToast(`Saved AI configuration for ${row.label}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
          AI Management
        </h1>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Configure Gemini models, daily usage limits, prompt versions, and monitor request/error
          telemetry.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-[#4E7A58]/30 bg-[#EAF3EC] dark:bg-emerald-500/10 px-4 py-3 text-xs text-[#2E5A38] dark:text-emerald-300">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        Gemini API keys remain strictly server-side in Supabase Edge Functions and are never exposed
        to the browser.
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">Loading AI settings...</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((row) => (
            <Card key={row.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Bot className="h-5 w-5 text-[#A49B78]" />
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                      {row.label}
                    </h2>
                    <p className="font-mono text-[11px] text-[#6E6256] dark:text-[#D3C8B8]">{row.feature_key}</p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#3B3028] dark:text-[#EDE5D8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.enabled}
                    onChange={(e) => updateLocal(row.id, { enabled: e.target.checked })}
                    className="h-4 w-4 accent-[#A49B78]"
                  />
                  <span>{row.enabled ? 'Enabled' : 'Disabled'}</span>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div>
                  <label className="block text-[#6E6256] dark:text-[#D3C8B8] mb-1">Model</label>
                  <select
                    value={row.model_name}
                    onChange={(e) => updateLocal(row.id, { model_name: e.target.value })}
                    className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-2.5 py-2 focus:border-[#A49B78] focus:outline-none"
                  >
                    <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                    <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#6E6256] dark:text-[#D3C8B8] mb-1">Daily Limit</label>
                  <input
                    type="number"
                    min={0}
                    value={row.daily_limit}
                    onChange={(e) => updateLocal(row.id, { daily_limit: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-2.5 py-2 focus:border-[#A49B78] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#6E6256] dark:text-[#D3C8B8] mb-1">Prompt Version</label>
                  <input
                    value={row.prompt_version}
                    onChange={(e) => updateLocal(row.id, { prompt_version: e.target.value })}
                    className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-2.5 py-2 focus:border-[#A49B78] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#DFD5C5] dark:border-white/10 pt-3">
                <div className="flex gap-2">
                  <Badge variant="cyan">Requests: {row.total_requests}</Badge>
                  <Badge variant={row.total_errors > 0 ? 'rose' : 'neutral'}>
                    Errors: {row.total_errors}
                  </Badge>
                </div>
                <Button
                  size="sm"
                  isLoading={savingId === row.id}
                  onClick={() => handleSave(row)}
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
