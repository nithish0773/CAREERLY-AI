import { useEffect, useState, type FormEvent } from 'react';
import { Save, Settings, ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useFeatureFlags } from '../../context/FeatureFlagContext';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { recordAuditLog } from '../../utils/adminAudit';

export function AdminSettingsPage() {
  const { user, profile } = useAuth();
  const { platformSettings, refreshFlags } = useFeatureFlags();
  const { showToast } = useToast();

  const [platformName, setPlatformName] = useState('CAREERLY AI');
  const [tagline, setTagline] = useState('Your Skills. Your Roadmap. Your Future.');
  const [supportEmail, setSupportEmail] = useState('admin@careerlyai.edu');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (platformSettings) {
      setPlatformName(platformSettings.platform_name);
      setTagline(platformSettings.tagline);
      setSupportEmail(platformSettings.support_email);
      setMaintenanceMode(platformSettings.maintenance_mode);
      setRegistrationEnabled(platformSettings.registration_enabled);
    }
  }, [platformSettings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !profile || !platformSettings) return;
    setSaving(true);

    const { error } = await supabase
      .from('platform_settings')
      .update({
        platform_name: platformName.trim(),
        tagline: tagline.trim(),
        support_email: supportEmail.trim(),
        maintenance_mode: maintenanceMode,
        registration_enabled: registrationEnabled,
        updated_by: user.id,
      })
      .eq('id', platformSettings.id);

    setSaving(false);
    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await recordAuditLog({
      adminId: user.id,
      adminEmail: profile.email,
      action: 'platform_settings.update',
      targetType: 'platform_settings',
      targetId: platformSettings.id,
      details: { maintenanceMode, registrationEnabled },
    });

    await refreshFlags();
    showToast('Platform settings saved.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Admin & Platform Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage platform branding, maintenance mode, registration availability, and admin account
          permissions.
        </p>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {profile?.full_name}
              </p>
              <p className="text-xs text-slate-500">{profile?.email}</p>
            </div>
          </div>
          <Badge variant={profile?.is_super_admin ? 'cyan' : 'emerald'}>
            {profile?.is_super_admin ? 'Super Admin' : 'Administrator'}
          </Badge>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Role promotion to Administrator is restricted to trusted Super Admins and database
          migrations. Students and recruiters cannot escalate their own privileges.
        </p>
      </Card>

      <Card>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Settings className="h-4.5 w-4.5 text-emerald-400" />
          Global Platform Configuration
        </h2>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-medium mb-1">Platform Name</label>
              <input
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Support Email</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Platform Tagline</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5"
            />
          </div>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 p-3.5 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                Platform Maintenance Mode
              </p>
              <p className="text-slate-500">
                Places student and recruiter modules into maintenance mode while keeping admin
                access active.
              </p>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 p-3.5 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                Allow New Student Registrations
              </p>
              <p className="text-slate-500">
                Controls whether new accounts can register on the public sign-up page.
              </p>
            </div>
            <input
              type="checkbox"
              checked={registrationEnabled}
              onChange={(e) => setRegistrationEnabled(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>

          <Button type="submit" isLoading={saving}>
            <Save className="h-4 w-4" />
            Save Platform Settings
          </Button>
        </form>
      </Card>
    </div>
  );
}
