import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { useAuth } from '../../hooks/useAuth';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { error: err } = await updatePassword(password);
    setSubmitting(false);

    if (err) {
      setError(err);
      return;
    }
    setDone(true);
    setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#EDE5D8] dark:bg-[#231D18] bg-grid-pattern px-4 py-12">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3B3028]">
              <Sparkles className="h-5 w-5 text-[#A49B78]" />
            </div>
            <span className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              CAREERLY <span className="text-[#A49B78]">AI</span>
            </span>
          </Link>
        </div>

        <Card glow className="p-6 sm:p-8">
          <h1 className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8] mb-2">
            Set New Password
          </h1>
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] mb-5">
            Choose a strong new password for your Careerly AI account.
          </p>

          {error && (
            <div className="mb-4 rounded-xl border border-[#EBC1C1] bg-[#FCECEC] px-3.5 py-2.5 text-xs text-[#8F3232]">
              {error}
            </div>
          )}

          {done ? (
            <div className="rounded-xl border border-[#B9D8C0] bg-[#EAF3EC] p-4 text-sm text-[#2E5A38] flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Password updated! Redirecting to dashboard...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password (6+ chars)"
              />
              <PasswordInput
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
              />
              <Button type="submit" className="w-full" isLoading={submitting}>
                Update Password
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
