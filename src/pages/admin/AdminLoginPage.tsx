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
    <div className="min-h-screen flex flex-col justify-center bg-[#EDE5D8] dark:bg-[#231D18] bg-grid-pattern px-4 py-12">
      <div className="absolute top-5 right-5 flex items-center gap-3">
        <Link
          to="/login"
          className="text-xs font-medium text-[#6E6256] hover:text-[#3B3028] transition-colors"
        >
          Student Portal
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3B3028] shadow-sm">
            <ShieldCheck className="h-6 w-6 text-[#A49B78]" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            CAREERLY <span className="text-[#A49B78]">AI</span> Admin
          </h1>
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
            Restricted administrator console · Role-verified via Supabase PostgreSQL
          </p>
        </div>

        <Card glow className="p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Administrator Sign In
            </h2>
            <Badge variant={isConfigured ? 'emerald' : 'amber'}>
              {isConfigured ? 'Protected' : 'Env Not Configured'}
            </Badge>
          </div>

          {user && profile && profile.role !== 'admin' && (
            <div className="mb-4 rounded-xl border border-[#E8D4A6] bg-[#FBF4E4] p-3.5 text-xs text-[#7A591B] space-y-2">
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
            <div className="mb-4 rounded-xl border border-[#E8D4A6] bg-[#FBF4E4] px-3.5 py-2.5 text-xs text-[#7A591B] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                <code>.env</code> to enable admin authentication.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-[#EBC1C1] bg-[#FCECEC] px-3.5 py-2.5 text-xs text-[#8F3232]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@careerlyai.edu"
                  className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] pl-10 pr-4 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8] focus:border-[#A49B78] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#8F8663] hover:text-[#3B3028] hover:underline">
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

          <p className="mt-5 text-center text-[11px] text-[#6E6256] dark:text-[#A49B78]">
            Admin accounts cannot be self-registered and are provisioned securely in Supabase.
          </p>
        </Card>
      </div>
    </div>
  );
}
