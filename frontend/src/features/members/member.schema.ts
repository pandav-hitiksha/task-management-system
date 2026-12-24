import { z } from 'zod';
import { BOARD_PERMISSION_VALUES, BoardPermission, BoardRole } from '../../constants/enums';

const permissionEnumValues = new Set<number>(BOARD_PERMISSION_VALUES);

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please select a user or valid email'),
  role: z.coerce
    .number()
    .refine((v): v is typeof BoardRole.READ | typeof BoardRole.WRITE => {
      return v === BoardRole.READ || v === BoardRole.WRITE;
    })
    .default(BoardRole.READ),
  permissions: z
    .array(
      z.coerce
        .number()
        .refine((v): v is BoardPermission => permissionEnumValues.has(v)),
    )
    .optional(),
});

export type InviteMemberFormValues = z.infer<typeof inviteMemberSchema>;
