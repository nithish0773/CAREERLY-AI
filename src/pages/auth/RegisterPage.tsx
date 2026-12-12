import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Mail, Sparkles, User } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../hooks/useAuth';
import { useFeatureFlags } from '../../context/FeatureFlagContext';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton';
import { PasswordInput } from '../../components/ui/PasswordInput';

export function RegisterPage() {
  const navigate = useNavigate();
  const { signUp, signInWithGoogle, isConfigured } = useAuth();
  const { isFeatureEnabled, platformSettings } = useFeatureFlags();
  const registrationAllowed =
    isFeatureEnabled('email_registration') && (platformSettings?.registration_enabled ?? true);
  const googleLoginEnabled = isFeatureEnabled('google_login');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignUp = async () => {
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
    setError('');
    setSuccessMsg('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: authError, requiresEmailVerification } = await signUp(
        fullName,
        email,
        password
      );

      if (authError) {
        setError(authError);
        return;
      }

      if (requiresEmailVerification) {
        setSuccessMsg(
          `Account created! Please check ${email} to verify your email before signing in.`
        );
        return;
      }

      navigate('/dashboard', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#EDE5D8] dark:bg-[#231D18] bg-grid-pattern px-4 py-12">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3B3028] shadow-sm">
              <Sparkles className="h-5 w-5 text-[#A49B78]" />
            </div>
            <span className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              CAREERLY <span className="text-[#A49B78]">AI</span>
            </span>
          </Link>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Create your personalized career readiness workspace
          </p>
        </div>

        <Card glow className="p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h1 className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Student Registration
            </h1>
            <Badge variant={isConfigured ? 'emerald' : 'amber'}>
              {isConfigured ? 'Supabase Auth' : 'Env Not Configured'}
            </Badge>
          </div>

          {!isConfigured && (
            <div className="mb-4 rounded-xl border border-[#E8D4A6] bg-[#FBF4E4] px-3.5 py-2.5 text-xs text-[#7A591B] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your{' '}
                <code>.env</code> file to enable registration.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-[#EBC1C1] bg-[#FCECEC] px-3.5 py-2.5 text-xs text-[#8F3232]">
              {error}
            </div>
          )}

          {!registrationAllowed ? (
            <div className="rounded-xl border border-[#E8D4A6] bg-[#FBF4E4] p-4 text-xs text-[#7A591B]">
              New student registrations are currently paused by the platform administrator.
            </div>
          ) : successMsg ? (
            <div className="rounded-xl border border-[#B9D8C0] bg-[#EAF3EC] p-4 text-sm text-[#2E5A38] flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Registration successful</p>
                <p className="text-xs mt-1">{successMsg}</p>
                <Link to="/login" className="inline-block mt-3 text-xs font-semibold underline">
                  Go to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] pl-10 pr-4 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8] focus:border-[#A49B78] focus:bg-white dark:focus:bg-[#2E2620] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] pl-10 pr-4 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8] focus:border-[#A49B78] focus:bg-white dark:focus:bg-[#2E2620] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                  Password
                </label>
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3B3028] dark:text-[#D3C8B8] mb-1.5">
                  Confirm Password
                </label>
                <PasswordInput
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                />
              </div>

              <Button type="submit" className="w-full" isLoading={submitting} disabled={googleLoading}>
                Create Account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}

          {registrationAllowed && !successMsg && googleLoginEnabled && (
            <GoogleAuthButton
              onClick={handleGoogleSignUp}
              isLoading={googleLoading}
              disabled={submitting}
            />
          )}

          <p className="mt-6 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#3B3028] dark:text-[#A49B78] hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
