import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../layouts/AuthLayout';
import { validateEmail } from '../../utils/validation';

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setSubmitting(true);
    const res = await requestPasswordReset(email);
    setSubmitting(false);
    setFeedback({ ok: res.ok, message: res.message });
  };

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter your email and we will prepare a gentle recovery link."
    >
      <div className="space-y-5">
        {feedback && (
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed ${
              feedback.ok
                ? 'border-[#C8D3C3] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
                : 'border-[#E5C9C4] bg-[var(--rose-soft)] text-[var(--rose-deep)]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <InputField
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(undefined);
            }}
            error={error}
          />

          <Button type="submit" variant="primary" className="w-full" loading={submitting}>
            Send recovery link
          </Button>
        </form>

        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <Link to="/auth/login" className="hover:text-[var(--text-strong)] underline underline-offset-2">
            Back to sign in
          </Link>
          <Link to="/auth/reset-password" className="text-[var(--sage-deep)] hover:underline underline-offset-2">
            Preview reset screen
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
