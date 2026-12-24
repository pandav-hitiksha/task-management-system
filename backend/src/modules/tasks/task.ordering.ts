import { TaskModel } from '../../models/task.model.js';

export const POSITION_STEP = 1024;
export const MIN_POSITION_GAP = 0.001;

// Computes a gap-based float position so reordering updates only one task document.
export function calculatePosition(
  prevPos: number | null,
  nextPos: number | null,
): { position: number; needsRebalance: boolean } {
  if (prevPos === null && nextPos === null) {
    return { position: POSITION_STEP, needsRebalance: false };
  }
  if (prevPos === null && nextPos !== null) {
    const position = nextPos / 2;
    return { position, needsRebalance: position < MIN_POSITION_GAP };
  }
  if (prevPos !== null && nextPos === null) {
    return { position: prevPos + POSITION_STEP, needsRebalance: false };
  }
  const position = ((prevPos as number) + (nextPos as number)) / 2;
  const gap = Math.abs((nextPos as number) - (prevPos as number));
  return { position, needsRebalance: gap < MIN_POSITION_GAP };
}

export async function getNextBoardPosition(boardId: string): Promise<number> {
  const last = await TaskModel.findOne({ boardId })
    .sort({ position: -1 })
    .select('position')
    .lean();
  return (last?.position ?? 0) + POSITION_STEP;
}

export async function rebalanceBoardTasks(boardId: string): Promise<void> {
  const tasks = await TaskModel.find({ boardId })
    .sort({ position: 1, createdAt: 1 })
    .select('_id')
    .lean();

  if (tasks.length === 0) return;

  const ops = tasks.map((task, idx) => ({
    updateOne: {
      filter: { _id: task._id },
      update: { $set: { position: (idx + 1) * POSITION_STEP } },
    },
  }));

  await TaskModel.bulkWrite(ops);
}
