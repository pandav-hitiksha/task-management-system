import { zodResolver } from '@hookform/resolvers/zod';
import {
  Briefcase,
  CalendarDays,
  Check,
  ChevronDown,
  KeyRound,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { AppShell } from '../../components/layout/AppShell';
import { Button, Card, InlineDropdown, Input } from '../../components/ui';
import { TEAM_ROLE_LABEL, TEAM_ROLE_VALUES, TeamRole } from '../../constants/enums';
import { cn } from '../../lib/cn';
import { useAuth } from '../auth/AuthContext';
import { AvatarUploader } from './AvatarUploader';
import {
  PASSWORD_CHECKLIST,
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordFormValues,
  type UpdateProfileFormValues,
} from './profile.schema';
import {
  useChangePassword,
  useRemoveAvatar,
  useSetPresetAvatar,
  useUpdateProfile,
  useUploadAvatar,
} from './useProfile';

export function ProfilePage() {
  const { user } = useAuth();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const setPresetAvatar = useSetPresetAvatar();
  const removeAvatar = useRemoveAvatar();
  const changePassword = useChangePassword();

  const profileForm = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user?.name ?? '',
      teamRole: user?.teamRole ?? TeamRole.FULLSTACK_ENGINEER,
    },
  });

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (user?.name) {
      profileForm.reset({
        name: user.name,
        teamRole: user.teamRole ?? TeamRole.FULLSTACK_ENGINEER,
      });
    }
  }, [user?.name, user?.teamRole, profileForm]);

  const roleValue = profileForm.watch('teamRole') ?? TeamRole.FULLSTACK_ENGINEER;
  const roleOptions = TEAM_ROLE_VALUES.map((value) => ({
    value,
    label: TEAM_ROLE_LABEL[value],
  }));

  const newPasswordValue = passwordForm.watch('newPassword') ?? '';

  const onSaveProfile = async (values: UpdateProfileFormValues) => {
    await updateProfile.mutateAsync(values);
  };

  const onChangePassword = async (values: ChangePasswordFormValues) => {
    await changePassword.mutateAsync({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
    passwordForm.reset({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
  };

  const memberSince = user?.createdAt
    ? new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(user.createdAt))
    : null;

  return (
    <AppShell title="Profile & Settings">
      <div className="space-y-5">
        {/* Heading */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Profile &amp; Security
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Manage your personal identity, profile picture, and password.
            </p>
          </div>
          {memberSince && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--text-muted)]">
              <CalendarDays className="h-3.5 w-3.5" />
              Joined {memberSince}
            </span>
          )}
        </div>

        {/* Full-width balanced 2-column grid with matching card heights */}
        <div className="grid gap-5 xl:grid-cols-12 items-stretch">
          {/* Account Profile + Avatar Picker */}
          <Card className="xl:col-span-7 p-5 sm:p-6 flex flex-col gap-5">
            <AvatarUploader
              name={user?.name ?? 'User'}
              email={user?.email ?? ''}
              avatarUrl={user?.avatarUrl ?? null}
              uploading={uploadAvatar.isPending}
              removing={removeAvatar.isPending}
              selectingPreset={setPresetAvatar.isPending}
              onUpload={async (file) => {
                await uploadAvatar.mutateAsync(file);
              }}
              onSelectPreset={async (url) => {
                await setPresetAvatar.mutateAsync(url);
              }}
              onRemove={async () => {
                await removeAvatar.mutateAsync();
              }}
            />

            <form
              onSubmit={profileForm.handleSubmit(onSaveProfile)}
              className="mt-auto grid gap-4 sm:grid-cols-2 border-t border-[var(--border-default)] pt-5"
              noValidate
            >
              <Input
                label="Full name"
                placeholder="Your display name"
                leftIcon={<UserIcon className="h-4 w-4" />}
                error={profileForm.formState.errors.name?.message}
                {...profileForm.register('name')}
              />

              <Input
                label="Email address"
                value={user?.email ?? ''}
                leftIcon={<Mail className="h-4 w-4" />}
                disabled
                readOnly
              />

              <div className="sm:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1.5 w-full sm:w-auto">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Role / Designation
                  </label>
                  <InlineDropdown<TeamRole>
                    ariaLabel="Select role or designation"
                    value={roleValue}
                    options={roleOptions}
                    side="top"
                    menuWidthClass="w-[min(230px,calc(100vw-4rem))]"
                    onSelect={(nextRole) =>
                      profileForm.setValue('teamRole', nextRole, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                    trigger={
                      <span className="flex h-9 w-full sm:w-[230px] items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] hover:border-[var(--brand)] transition-colors">
                        <span className="inline-flex items-center gap-2 truncate">
                          <Briefcase className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                          <span className="truncate">{TEAM_ROLE_LABEL[roleValue]}</span>
                        </span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                      </span>
                    }
                  />
                </div>

                <Button
                  type="submit"
                  size="sm"
                  loading={updateProfile.isPending}
                  disabled={!profileForm.formState.isDirty}
                  className="h-9 w-full sm:w-auto"
                >
                  Save changes
                </Button>
              </div>
            </form>
          </Card>

          {/* Security / Change Password Card */}
          <Card className="xl:col-span-5 p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Change Password
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Signs out all other active sessions automatically.
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                <KeyRound className="h-4 w-4" />
              </div>
            </div>

            <form
              onSubmit={passwordForm.handleSubmit(onChangePassword)}
              className="flex flex-1 flex-col gap-4 border-t border-[var(--border-default)] pt-5"
              noValidate
            >
              <Input
                label="Current password"
                type="password"
                placeholder="Enter your current password"
                autoComplete="current-password"
                error={passwordForm.formState.errors.currentPassword?.message}
                {...passwordForm.register('currentPassword')}
              />

              <Input
                label="New password"
                type="password"
                placeholder="Create a strong password"
                autoComplete="new-password"
                error={passwordForm.formState.errors.newPassword?.message}
                {...passwordForm.register('newPassword')}
              />

              <Input
                label="Confirm new password"
                type="password"
                placeholder="Re-enter new password"
                autoComplete="new-password"
                error={passwordForm.formState.errors.confirmPassword?.message}
                {...passwordForm.register('confirmPassword')}
              />

              {/* Compact single-line password rule note */}
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-muted)]">
                <span className="font-medium text-[var(--text-secondary)]">Must include:</span>
                {PASSWORD_CHECKLIST.map((rule, idx) => {
                  const passed = rule.test(newPasswordValue);
                  return (
                    <span
                      key={rule.label}
                      className={cn(
                        'inline-flex items-center gap-1 transition-colors',
                        passed && 'text-emerald-600 dark:text-emerald-400 font-medium',
                      )}
                    >
                      {passed && <Check className="h-3 w-3 stroke-[2.5]" />}
                      {rule.label}
                      {idx < PASSWORD_CHECKLIST.length - 1 && (
                        <span className="ml-1 text-[var(--border-hover)]">•</span>
                      )}
                    </span>
                  );
                })}
              </p>

              <div className="mt-auto flex items-center justify-end pt-1">
                <Button type="submit" size="sm" loading={changePassword.isPending}>
                  Update password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
