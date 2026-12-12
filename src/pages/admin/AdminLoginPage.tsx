import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { useAuth } from '../../hooks/useAuth';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { signInAsAdmin, signOut, user, profile, isConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!email.trim() || !password.trim()) {
      setError('Please enter both administrator email and password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const { error: authError } = await signInAsAdmin(email, password);
      if (authError) {
        setError(authError);
        return;
      }
      navigate('/admin/dashboard', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#f8fafc] dark:bg-[#080B16] bg-grid-pattern px-4 py-12">
      <div className="absolute top-5 right-5 flex items-center gap-3">
        <Link
          to="/login"
          className="text-xs font-medium text-slate-500 hover:text-[#8B5CF6] transition-colors"
        >
          Student Portal
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] shadow-lg shadow-purple-500/25">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            CAREERLY <span className="text-[#8B5CF6]">AI</span> Admin
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Restricted administrator console · Role-verified via Supabase PostgreSQL
          </p>
        </div>

        <Card glow className="p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Administrator Sign In
            </h2>
            <Badge variant={isConfigured ? 'cyan' : 'amber'}>
              {isConfigured ? 'Protected' : 'Env Not Configured'}
            </Badge>
          </div>

          {user && profile && profile.role !== 'admin' && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-300 space-y-2">
              <p>
                Currently signed in as <strong>{profile.email}</strong> ({profile.role}).
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => signOut()}
                className="w-full"
              >
                Sign out current session
              </Button>
            </div>
          )}

          {!isConfigured && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                <code>.env</code> to enable admin authentication.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@careerly.ai"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-[#8B5CF6] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" className="w-full" isLoading={submitting}>
              Admin Sign In
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Admin accounts cannot be self-registered and are provisioned securely in Supabase.
          </p>
        </Card>
      </div>
    </div>
  );
}
