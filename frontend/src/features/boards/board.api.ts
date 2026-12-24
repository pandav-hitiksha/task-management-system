import { api } from '../../lib/api';
import type { ApiSuccess } from '../../types/api.types';
import type { BoardFormValues } from './board.schema';
import type { BoardDto } from './board.types';

export async function listBoardsApi(): Promise<BoardDto[]> {
  const res = await api.get<ApiSuccess<{ boards: BoardDto[] }>>('/boards');
  return res.data.data.boards;
}

export async function getBoardApi(boardId: string): Promise<BoardDto> {
  const res = await api.get<ApiSuccess<{ board: BoardDto }>>(`/boards/${boardId}`);
  return res.data.data.board;
}

export async function createBoardApi(input: BoardFormValues): Promise<BoardDto> {
  const res = await api.post<ApiSuccess<{ board: BoardDto }>>('/boards', input);
  return res.data.data.board;
}

export async function updateBoardApi(
  boardId: string,
  input: Partial<BoardFormValues>,
): Promise<BoardDto> {
  const res = await api.patch<ApiSuccess<{ board: BoardDto }>>(`/boards/${boardId}`, input);
  return res.data.data.board;
}

export async function deleteBoardApi(boardId: string): Promise<{ id: string }> {
  const res = await api.delete<ApiSuccess<{ id: string }>>(`/boards/${boardId}`);
  return res.data.data;
}
