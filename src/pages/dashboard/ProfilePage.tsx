import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Shield, UserCircle2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';

export function ProfilePage() {
  const { user, profile, updateProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [recruiterVisible, setRecruiterVisible] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setBranch(profile.branch || '');
      setSemester(profile.semester || '');
      setTargetCompany(profile.target_company || '');
      setTargetRole(profile.target_role || '');
      setRecruiterVisible(Boolean(profile.recruiter_visible));
    }
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    const { error: updateErr } = await updateProfile({
      full_name: fullName.trim(),
      branch: branch.trim() || null,
      semester: semester.trim() || null,
      target_company: targetCompany.trim() || null,
      target_role: targetRole.trim() || null,
      recruiter_visible: recruiterVisible,
    });
    setSaving(false);

    if (updateErr) {
      setError(updateErr);
      return;
    }
    setSavedMsg('Profile saved to Supabase.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Profile & Account Settings
          </h1>
          <Badge variant="emerald">Supabase Connected</Badge>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage your student profile, academic details, and recruiter visibility preferences.
        </p>
      </div>

      <Card glow className="p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-white/[0.06] pb-4 mb-6">
          <UserCircle2 className="h-6 w-6 text-[#8B5CF6]" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {profile?.email || user?.email}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Account Role: <span className="capitalize font-medium">{profile?.role || 'student'}</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400">
            {error}
          </div>
        )}

        {savedMsg && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Branch / Degree
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="e.g. B.Tech Computer Science"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Semester / Year
              </label>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="e.g. Semester 6"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Company
              </label>
              <input
                type="text"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                placeholder="e.g. Amazon"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target Job Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Full Stack Developer"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3.5 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={recruiterVisible}
              onChange={(e) => setRecruiterVisible(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#8B5CF6]"
            />
            <div className="text-xs">
              <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-[#22D3EE]" />
                Allow authorized recruiters to view my verified skills & projects
              </p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Private resume files and mock interview answers are never shared with recruiters.
              </p>
            </div>
          </label>

          <Button type="submit" isLoading={saving}>
            Save Profile Changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
