import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, PasswordInput, PasswordStrengthHint } from '../../components/ui';
import { getApiErrorMessage } from '../../lib/api';
import { AuthLayout } from './AuthLayout';
import { resetPasswordApi } from './auth.api';
import { resetPasswordSchema, type ResetPasswordFormValues } from './auth.schema';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') ?? '';
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = async (values: ResetPasswordFormValues) => {
    if (!token) {
      setServerError('Reset token is missing from the link.');
      return;
    }
    setServerError(null);
    try {
      const message = await resetPasswordApi(token, values.password);
      toast.success(message);
      navigate('/login', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err));
    }
  };

  return (
    <AuthLayout
      headingStart="New"
      headingAccent="password"
      subtitle="Choose a strong password to secure your Cadence account."
      footer={
        <Link to="/login" className="font-semibold text-[var(--brand)] hover:underline">
          Back to Sign in
        </Link>
      }
    >
      {!token ? (
        <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-3 text-xs text-[var(--danger)]">
          This reset link is missing a valid token. Please request a new password reset.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
              {serverError}
            </div>
          )}

          <div className="space-y-1">
            <PasswordInput
              notched
              required
              label="New password"
              placeholder="Create a strong password"
              autoComplete="new-password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
              {...register('password')}
            />
            <PasswordStrengthHint password={passwordValue} />
          </div>

          <PasswordInput
            notched
            required
            label="Confirm password"
            placeholder="Repeat your new password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" className="h-11 w-full text-sm font-semibold" loading={isSubmitting}>
            <ShieldCheck className="h-4 w-4" />
            Update Password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
