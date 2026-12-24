import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../../lib/api';
import {
  createBoardApi,
  deleteBoardApi,
  getBoardApi,
  listBoardsApi,
  updateBoardApi,
} from './board.api';
import type { BoardFormValues } from './board.schema';
import type { BoardDto } from './board.types';

export const boardsKeys = {
  all: ['boards'] as const,
  detail: (boardId: string) => ['boards', boardId] as const,
};

export function useBoards() {
  return useQuery({
    queryKey: boardsKeys.all,
    queryFn: listBoardsApi,
  });
}

export function useBoard(boardId: string | undefined) {
  return useQuery({
    queryKey: boardsKeys.detail(boardId ?? ''),
    queryFn: () => getBoardApi(boardId!),
    enabled: Boolean(boardId),
  });
}

export function useCreateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BoardFormValues) => createBoardApi(input),
    onSuccess: (created) => {
      queryClient.setQueryData<BoardDto[]>(boardsKeys.all, (prev) =>
        prev ? [...prev, created] : [created],
      );
      toast.success(`Created board "${created.name}"`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useUpdateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, input }: { boardId: string; input: Partial<BoardFormValues> }) =>
      updateBoardApi(boardId, input),
    onSuccess: (updated) => {
      queryClient.setQueryData<BoardDto[]>(boardsKeys.all, (prev) =>
        prev ? prev.map((b) => (b.id === updated.id ? updated : b)) : [updated],
      );
      queryClient.setQueryData(boardsKeys.detail(updated.id), updated);
      toast.success('Board updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useDeleteBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (boardId: string) => deleteBoardApi(boardId),
    onSuccess: ({ id }) => {
      queryClient.setQueryData<BoardDto[]>(boardsKeys.all, (prev) =>
        prev ? prev.filter((b) => b.id !== id) : [],
      );
      queryClient.removeQueries({ queryKey: boardsKeys.detail(id) });
      toast.success('Board deleted');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}
