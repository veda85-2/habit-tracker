import { useEffect, useState } from 'react';
import { CheckCircle2, MailCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../layouts/AuthLayout';

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    pendingVerificationEmail,
    enterDemoMode,
    supabaseConfigured,
    mode,
    resendVerificationEmail,
    exchangeAuthCode,
  } = useAuth();

  const [verifyingCode, setVerifyingCode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const code = searchParams.get('code');
    const errDesc = searchParams.get('error_description');
    if (errDesc) {
      setStatusMessage({ ok: false, text: errDesc });
      return;
    }
    if (code && supabaseConfigured) {
      setVerifyingCode(true);
      void exchangeAuthCode(code).then((res) => {
        setVerifyingCode(false);
        setStatusMessage({ ok: res.ok, text: res.message });
      });
    }
  }, [searchParams, supabaseConfigured, exchangeAuthCode]);

  const handleResend = async () => {
    if (!pendingVerificationEmail) return;
    setResending(true);
    const res = await resendVerificationEmail(pendingVerificationEmail);
    setResending(false);
    setStatusMessage({ ok: res.ok, text: res.message });
  };

  const isVerifiedSession = supabaseConfigured && mode === 'authenticated';

  return (
    <AuthLayout
      title={isVerifiedSession ? 'Email verified' : 'Verify your email'}
      subtitle="One quiet step before your sanctuary opens."
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sage-soft)] text-[var(--sage-deep)] border border-[#C8D3C3]">
          {isVerifiedSession ? (
            <CheckCircle2 className="h-7 w-7" />
          ) : (
            <MailCheck className="h-7 w-7" />
          )}
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
              statusMessage.ok
                ? 'border-[#C8D3C3] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
                : 'border-[#E5C9C4] bg-[var(--rose-soft)] text-[var(--rose-deep)]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm leading-relaxed text-[var(--text-primary)]">
            {verifyingCode ? (
              'Confirming your verification link...'
            ) : isVerifiedSession ? (
              'Your email is confirmed and your Bloom account is ready.'
            ) : pendingVerificationEmail ? (
              <>
                We sent a confirmation link to{' '}
                <strong className="font-semibold text-[var(--text-strong)]">
                  {pendingVerificationEmail}
                </strong>
                . Open the link in your inbox to finish verifying your account.
              </>
            ) : (
              <>
                Check your inbox for a Bloom verification email. Once confirmed via Supabase Auth,
                you will be guided straight into onboarding.
              </>
            )}
          </p>
          {!supabaseConfigured && (
            <p className="text-xs text-[var(--text-muted)]">
              Configure Supabase keys in <code>.env.local</code> to send live verification emails.
            </p>
          )}
        </div>

        <div className="space-y-2.5 pt-2">
          {isVerifiedSession && (
            <Button
              variant="primary"
              className="w-full"
              onClick={() => navigate('/dashboard')}
            >
              Continue to Bloom
            </Button>
          )}

          {!isVerifiedSession && supabaseConfigured && pendingVerificationEmail && (
            <Button
              variant="secondary"
              className="w-full"
              loading={resending}
              onClick={handleResend}
            >
              Resend verification email
            </Button>
          )}

          {!supabaseConfigured && (
            <Button
              variant="primary"
              className="w-full"
              leftIcon={<Sparkles className="h-4 w-4" />}
              onClick={() => {
                enterDemoMode();
                navigate('/dashboard');
              }}
            >
              Continue in Interactive Demo Mode
            </Button>
          )}

          <Link to="/auth/login" className="block">
            <Button variant="secondary" className="w-full">
              Back to Sign in
            </Button>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
