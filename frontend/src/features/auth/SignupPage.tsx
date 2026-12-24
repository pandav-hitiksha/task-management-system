import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, User, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Input, PasswordInput, PasswordStrengthHint } from '../../components/ui';
import { getApiErrorMessage } from '../../lib/api';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';
import { signupSchema, type SignupFormValues } from './auth.schema';

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(true);
  const [termsError, setTermsError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null);
    if (!agreed) {
      setTermsError('Please accept the User Agreement & Privacy Policy to continue.');
      return;
    }
    setTermsError(null);

    try {
      await signup(values);
      toast.success('Account created! Welcome to Cadence.');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err));
    }
  };

  return (
    <AuthLayout
      headingStart="Welcome to"
      headingAccent="Cadence"
      subtitle="Please enter your details to create an account."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[var(--brand)] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
            {serverError}
          </div>
        )}

        <Input
          notched
          required
          label="Full name"
          placeholder="ex: John Doe"
          autoComplete="name"
          leftIcon={<User className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          notched
          required
          label="Email"
          type="email"
          placeholder="ex: example@domain.com"
          autoComplete="email"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="space-y-1">
          <PasswordInput
            notched
            required
            label="Password"
            placeholder="Create a strong password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.password?.message}
            {...register('password')}
          />
          <PasswordStrengthHint password={passwordValue} />
        </div>

        <div className="space-y-1 pt-0.5">
          <label className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                if (e.target.checked) setTermsError(null);
              }}
              className="h-4 w-4 rounded border-[var(--border-default)] accent-[var(--brand)] cursor-pointer"
            />
            <span>
              I have read and agree to the{' '}
              <span className="font-medium text-[var(--brand)]">User Agreement</span> &amp;{' '}
              <span className="font-medium text-[var(--brand)]">Privacy Policy</span>
            </span>
          </label>
          {termsError && <p className="text-xs text-[var(--danger)]">{termsError}</p>}
        </div>

        <Button type="submit" className="h-11 w-full text-sm font-semibold" loading={isSubmitting}>
          <UserPlus className="h-4 w-4" />
          Sign Up
        </Button>
      </form>
    </AuthLayout>
  );
}
