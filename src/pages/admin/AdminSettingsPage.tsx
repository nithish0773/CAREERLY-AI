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
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
          Admin & Platform Settings
        </h1>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Manage platform branding, maintenance mode, registration availability, and admin account
          permissions.
        </p>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#DFD5C5] dark:border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#A49B78]" />
            <div>
              <p className="text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                {profile?.full_name}
              </p>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">{profile?.email}</p>
            </div>
          </div>
          <Badge variant={profile?.is_super_admin ? 'cyan' : 'emerald'}>
            {profile?.is_super_admin ? 'Super Admin' : 'Administrator'}
          </Badge>
        </div>
        <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
          Role promotion to Administrator is restricted to trusted Super Admins and database
          migrations. Students and recruiters cannot escalate their own privileges.
        </p>
      </Card>

      <Card>
        <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4 flex items-center gap-2">
          <Settings className="h-4.5 w-4.5 text-[#A49B78]" />
          Global Platform Configuration
        </h2>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Platform Name</label>
              <input
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2.5 focus:border-[#A49B78] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Support Email</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2.5 focus:border-[#A49B78] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1">Platform Tagline</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2.5 focus:border-[#A49B78] focus:outline-none"
            />
          </div>

          <label className="flex items-center justify-between rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-3.5 cursor-pointer">
            <div>
              <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Platform Maintenance Mode
              </p>
              <p className="text-[#6E6256] dark:text-[#D3C8B8]">
                Places student and recruiter modules into maintenance mode while keeping admin
                access active.
              </p>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="h-4 w-4 accent-[#A49B78]"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-3.5 cursor-pointer">
            <div>
              <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Allow New Student Registrations
              </p>
              <p className="text-[#6E6256] dark:text-[#D3C8B8]">
                Controls whether new accounts can register on the public sign-up page.
              </p>
            </div>
            <input
              type="checkbox"
              checked={registrationEnabled}
              onChange={(e) => setRegistrationEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#A49B78]"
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
