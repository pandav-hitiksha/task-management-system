import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { Button, Input } from '../../components/ui';
import { getApiErrorMessage } from '../../lib/api';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';
import { forgotPasswordApi } from './auth.api';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from './auth.schema';

export function ForgotPasswordPage() {
  const { user } = useAuth();
  const location = useLocation();
  const passedEmail = (location.state as { email?: string } | null)?.email?.trim() || '';
  const initialEmail = user?.email || passedEmail;
  const isLocked = Boolean(initialEmail);

  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    try {
      // Disabled inputs are omitted from DOM submission, so fall back to locked initialEmail.
      const message = await forgotPasswordApi(isLocked ? initialEmail : values.email);
      setSubmittedMessage(message);
    } catch (err) {
      setServerError(getApiErrorMessage(err));
    }
  };

  return (
    <AuthLayout
      headingStart="Reset"
      headingAccent="password"
      subtitle={
        isLocked
          ? 'We will generate a password reset link for this account.'
          : 'Enter your email address and we will send you a reset link.'
      }
      footer={
        <Link to="/login" className="font-semibold text-[var(--brand)] hover:underline">
          Back to Sign in
        </Link>
      }
    >
      {submittedMessage ? (
        <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-[var(--text-primary)]">{submittedMessage}</p>
          <p className="text-xs text-[var(--text-muted)]">
            If an email provider is not connected yet, check the backend server logs for the reset URL.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
              {serverError}
            </div>
          )}

          <Input
            notched
            required
            label="Email"
            type="email"
            placeholder="ex: example@domain.com"
            autoComplete="email"
            disabled={isLocked}
            leftIcon={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Button type="submit" className="h-11 w-full text-sm font-semibold" loading={isSubmitting}>
            Send Reset Link
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
