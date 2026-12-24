import { Router } from 'express';
import { authRouter } from '../modules/auth/auth.routes.js';
import { boardsRouter } from '../modules/boards/board.routes.js';
import { commentsRouter } from '../modules/comments/comment.routes.js';
import { dashboardRouter } from '../modules/dashboard/dashboard.routes.js';
import { notificationsRouter } from '../modules/notifications/notification.routes.js';
import { profileRouter } from '../modules/profile/profile.routes.js';
import { reportsRouter } from '../modules/reports/report.routes.js';
import { tasksRouter } from '../modules/tasks/task.routes.js';
import { timeEntriesRouter } from '../modules/timeEntries/timeEntry.routes.js';
import { usersRouter } from '../modules/users/user.routes.js';
import { workspaceRouter } from '../modules/workspace/workspace.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/profile', profileRouter);
router.use('/users', usersRouter);
router.use('/workspace', workspaceRouter);
router.use('/boards', boardsRouter);
router.use('/tasks', tasksRouter);
router.use('/time-entries', timeEntriesRouter);
router.use('/comments', commentsRouter);
router.use('/notifications', notificationsRouter);
router.use('/dashboard', dashboardRouter);
router.use('/reports', reportsRouter);

export const apiRouter = router;
