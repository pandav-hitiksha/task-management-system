import { z } from 'zod';
import {
  PRESET_AVATARS,
  TEAM_ROLE_VALUES,
  type TeamRole,
} from '../../constants/enums.js';
import { nameSchema, passwordSchema } from '../../utils/validators.js';

export const updateProfileSchema = z.object({
  name: nameSchema,
  teamRole: z
    .coerce
    .number()
    .int()
    .refine(
      (v): v is TeamRole => (TEAM_ROLE_VALUES as readonly number[]).includes(v),
      { message: 'Please select a valid role' },
    )
    .optional(),
});

export const setPresetAvatarSchema = z.object({
  avatarUrl: z
    .string()
    .trim()
    .refine(
      (url): url is (typeof PRESET_AVATARS)[number] =>
        (PRESET_AVATARS as readonly string[]).includes(url),
      { message: 'Please select a valid default avatar' },
    ),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SetPresetAvatarInput = z.infer<typeof setPresetAvatarSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
