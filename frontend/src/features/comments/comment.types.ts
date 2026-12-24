export interface CommentAuthor {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface TaskCommentDto {
  id: string;
  taskId: string;
  boardId: string;
  authorId: string;
  author: CommentAuthor;
  body: string;
  createdAt: string;
}
