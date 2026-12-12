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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Profile & Account Settings
          </h1>
          <Badge variant="emerald">Supabase Connected</Badge>
        </div>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Manage your student profile, academic details, and career target preferences.
        </p>
      </div>

      <Card glow className="p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-[#DFD5C5] dark:border-white/10 pb-4 mb-6">
          <UserCircle2 className="h-6 w-6 text-[#A49B78]" />
          <div>
            <p className="text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
              {profile?.email || user?.email}
            </p>
            <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
              Account Role: <span className="capitalize font-medium">{profile?.role || 'student'}</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-[#EBC1C1] bg-[#FCECEC] px-4 py-2.5 text-xs text-[#8F3232]">
            {error}
          </div>
        )}

        {savedMsg && (
          <div className="mb-4 rounded-xl border border-[#B9D8C0] bg-[#EAF3EC] px-4 py-2.5 text-xs text-[#2E5A38] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] px-3.5 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                Branch / Degree
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="e.g. B.Tech Computer Science"
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] px-3.5 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                Semester / Year
              </label>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="e.g. Semester 6"
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] px-3.5 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                Target Company
              </label>
              <input
                type="text"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                placeholder="e.g. Amazon"
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] px-3.5 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
              Target Job Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Full Stack Developer"
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] px-3.5 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8]"
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-[#231D18] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={recruiterVisible}
              onChange={(e) => setRecruiterVisible(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#A49B78]"
            />
            <div className="text-xs">
              <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8] flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-[#A49B78]" />
                Allow verified profile visibility
              </p>
              <p className="text-[#6E6256] dark:text-[#D3C8B8] mt-0.5">
                Private resume files and mock interview answers are never shared publicly.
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
