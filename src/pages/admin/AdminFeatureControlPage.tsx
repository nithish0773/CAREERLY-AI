import { useState } from 'react';
import { Sliders, Wrench } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useFeatureFlags } from '../../context/FeatureFlagContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { recordAuditLog } from '../../utils/adminAudit';
import type { FeatureFlagRow } from '../../types/database';

export function AdminFeatureControlPage() {
  const { flags, loading, refreshFlags } = useFeatureFlags();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const toggleField = async (
    flag: FeatureFlagRow,
    field: 'enabled' | 'maintenance_mode'
  ) => {
    if (!supabase || !user || !profile) return;
    setBusyKey(flag.feature_key);

    const nextValue = !flag[field];
    const { error } = await supabase
      .from('feature_flags')
      .update({ [field]: nextValue, updated_by: user.id })
      .eq('id', flag.id);

    setBusyKey(null);
    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await recordAuditLog({
      adminId: user.id,
      adminEmail: profile.email,
      action: `feature_flag.${field}`,
      targetType: 'feature_flags',
      targetId: flag.feature_key,
      details: { label: flag.label, [field]: nextValue },
    });

    await refreshFlags();
    showToast(`${flag.label} updated.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
          Feature Control
        </h1>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Enable, disable, or place application modules into maintenance mode in real time.
        </p>
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">Loading feature flags...</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {flags.map((flag) => (
            <Card key={flag.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-[#A49B78]" />
                    <h2 className="font-display text-sm font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                      {flag.label}
                    </h2>
                  </div>
                  <Badge variant={flag.maintenance_mode ? 'amber' : flag.enabled ? 'emerald' : 'rose'}>
                    {flag.maintenance_mode ? 'Maintenance' : flag.enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">{flag.description}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD5C5] dark:border-white/10 pt-3 text-xs">
                <span className="font-mono text-[11px] text-[#8A7E70]">
                  Updated {new Date(flag.updated_at).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={busyKey === flag.feature_key}
                    onClick={() => toggleField(flag, 'maintenance_mode')}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      flag.maintenance_mode
                        ? 'border-[#7A591B]/30 bg-[#FBF4E4] text-[#7A591B] dark:bg-amber-500/15 dark:text-amber-300'
                        : 'border-[#DFD5C5] dark:border-white/10 text-[#6E6256] dark:text-[#D3C8B8]'
                    }`}
                  >
                    <Wrench className="h-3 w-3" />
                    Maintenance
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === flag.feature_key}
                    onClick={() => toggleField(flag, 'enabled')}
                    className={`rounded-lg px-3 py-1 text-[11px] font-semibold text-white cursor-pointer ${
                      flag.enabled ? 'bg-[#4E7A58] hover:bg-[#3F6648]' : 'bg-[#8F3232] hover:bg-[#762626]'
                    }`}
                  >
                    {flag.enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
