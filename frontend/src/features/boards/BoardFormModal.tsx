import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input, Modal, Textarea } from '../../components/ui';
import { BOARD_COLORS } from '../../constants/enums';
import { cn } from '../../lib/cn';
import { boardFormSchema, type BoardFormValues } from './board.schema';
import type { BoardDto } from './board.types';

interface BoardFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: BoardFormValues) => Promise<void>;
  initialBoard?: BoardDto | null;
  loading?: boolean;
}

export function BoardFormModal({
  open,
  onClose,
  onSubmit,
  initialBoard,
  loading = false,
}: BoardFormModalProps) {
  const isEditing = Boolean(initialBoard);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<BoardFormValues>({
    resolver: zodResolver(boardFormSchema),
    defaultValues: { name: '', description: '', color: BOARD_COLORS[0] },
  });

  const selectedColor = watch('color');

  useEffect(() => {
    if (!open) return;
    if (initialBoard) {
      reset({
        name: initialBoard.name,
        description: initialBoard.description,
        color: BOARD_COLORS.includes(initialBoard.color as (typeof BOARD_COLORS)[number])
          ? (initialBoard.color as (typeof BOARD_COLORS)[number])
          : BOARD_COLORS[0],
      });
    } else {
      reset({ name: '', description: '', color: BOARD_COLORS[0] });
    }
  }, [open, initialBoard, reset]);

  const handleFormSubmit = async (values: BoardFormValues) => {
    await onSubmit(values);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit board' : 'Create new board'}
      description={
        isEditing
          ? 'Update your board name, description, or accent color.'
          : 'Organize related tasks inside a dedicated board.'
      }
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            size="sm"
            loading={loading}
            type="submit"
            form="board-form"
          >
            {isEditing ? 'Save changes' : 'Create board'}
          </Button>
        </>
      }
    >
      <form
        id="board-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="space-y-4"
        noValidate
      >
        <Input
          label="Board name"
          placeholder="e.g. Product Launch, Sprint 12..."
          autoFocus
          required
          error={errors.name?.message}
          {...register('name')}
        />

        <Textarea
          label="Description"
          placeholder="Optional context for what lives in this board"
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[var(--text-secondary)]">
            Board accent color
          </span>
          <div className="flex items-center gap-2.5">
            {BOARD_COLORS.map((color) => {
              const active = selectedColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue('color', color, { shouldValidate: true })}
                  aria-label={`Select color ${color}`}
                  style={{ backgroundColor: color }}
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full transition-transform cursor-pointer',
                    active
                      ? 'scale-110 ring-2 ring-offset-2 ring-[var(--text-primary)] ring-offset-[var(--bg-surface)]'
                      : 'hover:scale-105 opacity-85 hover:opacity-100',
                  )}
                >
                  {active && <Check className="h-3.5 w-3.5 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
