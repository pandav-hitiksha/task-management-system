import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { BoardPermission, BoardRole } from '../../constants/enums';
import { getApiErrorMessage } from '../../lib/api';
import { boardsKeys } from '../boards/useBoards';
import {
  inviteMemberApi,
  listBoardMembersApi,
  removeMemberApi,
  searchUsersApi,
  updateMemberRoleApi,
} from './member.api';
import type { InviteMemberFormValues } from './member.schema';

export const membersKeys = {
  byBoard: (boardId: string) => ['boards', boardId, 'members'] as const,
  userSearch: (q: string, excludeBoardId?: string) =>
    ['users', 'search', q, excludeBoardId ?? ''] as const,
};

export function useBoardMembers(boardId: string | undefined) {
  return useQuery({
    queryKey: membersKeys.byBoard(boardId ?? ''),
    queryFn: () => listBoardMembersApi(boardId!),
    enabled: Boolean(boardId),
  });
}

export function useUserSearch(params: {
  q: string;
  excludeBoardId?: string;
  enabled?: boolean;
}) {
  return useInfiniteQuery({
    queryKey: membersKeys.userSearch(params.q, params.excludeBoardId),
    queryFn: ({ pageParam }) =>
      searchUsersApi({
        q: params.q,
        page: pageParam,
        limit: 10,
        excludeBoardId: params.excludeBoardId,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    enabled: params.enabled ?? true,
  });
}

export function useInviteMember(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteMemberFormValues) => inviteMemberApi(boardId, input),
    onSuccess: (member) => {
      void queryClient.invalidateQueries({ queryKey: membersKeys.byBoard(boardId) });
      void queryClient.invalidateQueries({ queryKey: ['users', 'search'] });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(boardId) });
      toast.success(`Shared board with ${member.name}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useUpdateMemberRole(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      role,
      permissions,
    }: {
      userId: string;
      role?: BoardRole;
      permissions?: BoardPermission[];
    }) => updateMemberRoleApi(boardId, userId, { role, permissions }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: membersKeys.byBoard(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(boardId) });
      toast.success('Member permissions updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useRemoveMember(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeMemberApi(boardId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: membersKeys.byBoard(boardId) });
      void queryClient.invalidateQueries({ queryKey: ['users', 'search'] });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardsKeys.detail(boardId) });
      toast.success('Member access removed');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}
