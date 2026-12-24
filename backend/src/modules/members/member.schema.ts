import { z } from 'zod';
import {
  BOARD_PERMISSION_VALUES,
  BoardPermission,
  BoardRole,
} from '../../constants/enums.js';
import { emailSchema, objectIdSchema } from '../../utils/validators.js';

const shareableRoleSchema = z
  .coerce
  .number()
  .int()
  .refine((v): v is typeof BoardRole.READ | typeof BoardRole.WRITE => {
    return v === BoardRole.READ || v === BoardRole.WRITE;
  }, { message: 'Role must be Read (1) or Write (2)' });

const permissionsArraySchema = z
  .array(
    z
      .coerce
      .number()
      .int()
      .refine(
        (v): v is BoardPermission =>
          (BOARD_PERMISSION_VALUES as readonly number[]).includes(v),
        { message: 'Invalid permission code' },
      ),
  )
  .min(1, 'Select at least one permission')
  .max(BOARD_PERMISSION_VALUES.length);

export const memberUserParamSchema = z.object({
  boardId: objectIdSchema,
  userId: objectIdSchema,
});

export const inviteMemberSchema = z.object({
  email: emailSchema,
  role: shareableRoleSchema.default(BoardRole.READ),
  permissions: permissionsArraySchema.optional(),
});

export const updateMemberRoleSchema = z
  .object({
    role: shareableRoleSchema.optional(),
    permissions: permissionsArraySchema.optional(),
  })
  .refine((data) => data.role !== undefined || data.permissions !== undefined, {
    message: 'Provide role or permissions to update',
  });

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
