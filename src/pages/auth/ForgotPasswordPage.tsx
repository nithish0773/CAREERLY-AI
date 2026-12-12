import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail, Sparkles } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../hooks/useAuth';

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    const { error: resetErr } = await sendPasswordReset(email);
    setSubmitting(false);

    if (resetErr) {
      setError(resetErr);
      return;
    }
    setSubmitted(true);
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
            Reset Password
          </h1>
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] mb-5">
            Enter your registered email to receive a Supabase password recovery link.
          </p>

          {error && (
            <div className="mb-4 rounded-xl border border-[#EBC1C1] bg-[#FCECEC] px-3.5 py-2.5 text-xs text-[#8F3232]">
              {error}
            </div>
          )}

          {submitted ? (
            <div className="rounded-xl border border-[#B9D8C0] bg-[#EAF3EC] p-4 text-sm text-[#2E5A38] flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Reset email sent</p>
                <p className="text-xs mt-1">
                  If an account exists for {email}, a recovery link has been sent to your inbox.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] pl-10 pr-4 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8] focus:border-[#A49B78] focus:bg-white focus:outline-none"
                />
              </div>
              <Button type="submit" className="w-full" isLoading={submitting}>
                Send Reset Link
              </Button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6256] hover:text-[#3B3028]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
