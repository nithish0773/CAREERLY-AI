import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Mail, Sparkles } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../hooks/useAuth';
import { useFeatureFlags } from '../../context/FeatureFlagContext';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton';
import { PasswordInput } from '../../components/ui/PasswordInput';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signInWithGoogle, isConfigured } = useAuth();
  const { isFeatureEnabled } = useFeatureFlags();
  const googleLoginEnabled = isFeatureEnabled('google_login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const rawFrom = (location.state as { from?: string } | null)?.from;
  const from = rawFrom && !rawFrom.startsWith('/admin') ? rawFrom : '/dashboard';

  const handleGoogleSignIn = async () => {
    if (submitting || googleLoading) return;
    setError('');
    setGoogleLoading(true);
    try {
      const { error: googleErr } = await signInWithGoogle();
      if (googleErr) {
        setError(googleErr);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || googleLoading) return;
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const { error: authError, role } = await signIn(email, password);
      if (authError) {
        setError(authError);
        return;
      }
      if (role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
        return;
      }
      navigate(from, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#f8fafc] dark:bg-[#080B16] bg-grid-pattern px-4 py-12">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6]">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-xl font-bold text-slate-900 dark:text-white">
              CAREERLY <span className="text-[#8B5CF6]">AI</span>
            </span>
          </Link>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sign in to access your career preparation dashboard
          </p>
        </div>

        <Card glow className="p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Student Login
            </h1>
            <Badge variant={isConfigured ? 'emerald' : 'amber'}>
              {isConfigured ? 'Supabase Auth' : 'Env Not Configured'}
            </Badge>
          </div>

          {!isConfigured && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your{' '}
                <code>.env</code> file to enable sign-in.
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
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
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

            <Button type="submit" className="w-full" isLoading={submitting} disabled={googleLoading}>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {googleLoginEnabled && (
            <GoogleAuthButton
              onClick={handleGoogleSignIn}
              isLoading={googleLoading}
              disabled={submitting}
            />
          )}

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-[#8B5CF6] hover:underline">
              Create student account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
