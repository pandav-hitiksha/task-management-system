import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Avatar, Button, Skeleton } from '../../components/ui';
import { useAuth } from '../auth/AuthContext';
import {
  useCreateComment,
  useDeleteComment,
  useTaskComments,
} from './useComments';

interface TaskCommentsPanelProps {
  taskId: string;
  isBoardOwner?: boolean;
}

function formatCommentTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(iso),
  );
}

export function TaskCommentsPanel({
  taskId,
  isBoardOwner = false,
}: TaskCommentsPanelProps) {
  const { user } = useAuth();
  const [body, setBody] = useState('');
  const { data: comments = [], isLoading } = useTaskComments(taskId);
  const createComment = useCreateComment(taskId);
  const deleteComment = useDeleteComment(taskId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    await createComment.mutateAsync(trimmed);
    setBody('');
  };

  return (
    <div className="space-y-3 border-t border-[var(--border-default)] pt-4">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
        <MessageSquare className="h-3.5 w-3.5 text-[var(--brand-text)]" />
        Comments &amp; Activity ({comments.length})
      </div>

      {/* Existing comments */}
      <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-4/5" />
          </div>
        ) : comments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border-default)] py-4 text-center text-[11.5px] text-[var(--text-muted)]">
            No comments yet. Share an update or mention next steps.
          </p>
        ) : (
          comments.map((comment) => {
            const canDelete = comment.authorId === user?.id || isBoardOwner;
            return (
              <div
                key={comment.id}
                className="group flex items-start gap-2.5 rounded-xl bg-[var(--bg-canvas)]/70 px-3 py-2"
              >
                <Avatar
                  name={comment.author.name}
                  src={comment.author.avatarUrl}
                  size="xs"
                  className="mt-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate text-[11.5px] font-semibold text-[var(--text-primary)]">
                        {comment.author.name}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                        {formatCommentTime(comment.createdAt)}
                      </span>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        aria-label="Delete comment"
                        onClick={() => deleteComment.mutate(comment.id)}
                        className="rounded p-0.5 text-[var(--text-muted)] opacity-60 sm:opacity-0 sm:group-hover:opacity-100 hover:text-[var(--danger)] transition-all cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-[var(--text-secondary)] leading-relaxed">
                    {comment.body}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Clean unified comment composer */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] focus-within:border-[var(--brand)] focus-within:ring-2 focus-within:ring-[var(--brand)]/20 transition-all"
      >
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSubmit(e);
            }
          }}
          placeholder="Write a comment..."
          maxLength={1500}
          className="w-full resize-none bg-transparent px-3 pt-2.5 pb-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)]/60 bg-[var(--bg-canvas)]/50 px-2.5 py-1.5">
          <span className="text-[10px] text-[var(--text-muted)]">
            Enter to send &middot; Shift+Enter newline
          </span>
          <Button
            type="submit"
            size="sm"
            loading={createComment.isPending}
            disabled={!body.trim()}
            className="h-7 rounded-lg px-2.5 text-[11px] shrink-0"
          >
            <Send className="h-3 w-3" />
            Send
          </Button>
        </div>
      </form>
    </div>
  );
}
