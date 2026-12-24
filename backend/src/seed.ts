import mongoose from 'mongoose';
import { env } from './config/env.js';
import {
  BOARD_PERMISSION_VALUES,
  BoardPermission,
  BoardRole,
  NotificationType,
  PRESET_AVATARS,
  ROLE_DEFAULT_PERMISSIONS,
  TaskPriority,
  TaskStatus,
  TeamRole,
} from './constants/enums.js';
import { BoardModel } from './models/board.model.js';
import { BoardMemberModel } from './models/boardMember.model.js';
import { NotificationModel } from './models/notification.model.js';
import { TaskModel } from './models/task.model.js';
import { TaskCommentModel } from './models/taskComment.model.js';
import { TimeEntryModel } from './models/timeEntry.model.js';
import { UserModel } from './models/user.model.js';
import { hashPassword } from './utils/crypto.js';

const PRIMARY_OWNER_EMAIL = 'pandavhitiksha@gmail.com';
const DEMO_PASSWORD = 'Cadence@123';
const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(days: number, hourUtc = 10): Date {
  const d = new Date(Date.now() - days * DAY_MS);
  d.setUTCHours(hourUtc, 15, 0, 0);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date(Date.now() + days * DAY_MS);
  d.setUTCHours(12, 0, 0, 0);
  return d;
}

const SEED_USERS = [
  {
    name: 'Aarav Patel',
    email: 'aarav.patel@cadence.dev',
    teamRole: TeamRole.TECH_LEAD,
    avatarUrl: PRESET_AVATARS[3],
  },
  {
    name: 'Meera Nair',
    email: 'meera.nair@cadence.dev',
    teamRole: TeamRole.UI_UX_DESIGNER,
    avatarUrl: PRESET_AVATARS[4],
  },
  {
    name: 'Rohan Shah',
    email: 'rohan.shah@cadence.dev',
    teamRole: TeamRole.BACKEND_ENGINEER,
    avatarUrl: PRESET_AVATARS[1],
  },
  {
    name: 'Ananya Verma',
    email: 'ananya.verma@cadence.dev',
    teamRole: TeamRole.FRONTEND_ENGINEER,
    avatarUrl: PRESET_AVATARS[2],
  },
  {
    name: 'Kabir Mehta',
    email: 'kabir.mehta@cadence.dev',
    teamRole: TeamRole.FULLSTACK_ENGINEER,
    avatarUrl: PRESET_AVATARS[5],
  },
  {
    name: 'Diya Kulkarni',
    email: 'diya.kulkarni@cadence.dev',
    teamRole: TeamRole.QA_ENGINEER,
    avatarUrl: PRESET_AVATARS[0],
  },
  {
    name: 'Vikram Joshi',
    email: 'vikram.joshi@cadence.dev',
    teamRole: TeamRole.DEVOPS_ENGINEER,
    avatarUrl: PRESET_AVATARS[3],
  },
  {
    name: 'Sneha Iyer',
    email: 'sneha.iyer@cadence.dev',
    teamRole: TeamRole.DATA_ANALYST,
    avatarUrl: PRESET_AVATARS[4],
  },
  {
    name: 'Arjun Desai',
    email: 'arjun.desai@cadence.dev',
    teamRole: TeamRole.PROJECT_COORDINATOR,
    avatarUrl: PRESET_AVATARS[1],
  },
  {
    name: 'Kavya Sharma',
    email: 'kavya.sharma@cadence.dev',
    teamRole: TeamRole.FRONTEND_ENGINEER,
    avatarUrl: PRESET_AVATARS[2],
  },
] as const;

interface SeedTaskSpec {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdDaysAgo: number;
  dueOffsetDays: number | null;
  assigneeIndexes: number[]; // index into teamUsers (0 = Hitiksha, 1..10 = SEED_USERS)
  creatorIndex: number;
}

const BOARD_SPECS = [
  {
    name: 'Cadence Web Platform',
    description: 'Core web app delivery, API security, real-time sync, and dashboard UX.',
    color: '#0F766E',
    ownerIndex: 0, // Hitiksha owns
    members: [
      { idx: 1, role: BoardRole.WRITE, permissions: [...BOARD_PERMISSION_VALUES] }, // Tech Lead (co-admin)
      { idx: 2, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 3, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 4, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      {
        idx: 6,
        role: BoardRole.READ,
        permissions: [
          BoardPermission.VIEW_BOARD,
          BoardPermission.CHANGE_STATUS,
          BoardPermission.VIEW_REPORTS,
        ], // QA custom
      },
      { idx: 7, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
    ],
    tasks: [
      {
        title: 'Migrate refresh tokens to Redis store',
        description: 'Move opaque refresh token families into Redis with TTL rotation and reuse detection.',
        priority: TaskPriority.URGENT,
        status: TaskStatus.DONE,
        createdDaysAgo: 44,
        dueOffsetDays: -38,
        assigneeIndexes: [0, 3],
        creatorIndex: 0,
      },
      {
        title: 'Implement AES-256-GCM payload crypto',
        description: 'Encrypt JSON payloads symmetrically across /api/v1 while skipping multipart uploads.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        createdDaysAgo: 41,
        dueOffsetDays: -35,
        assigneeIndexes: [3, 1],
        creatorIndex: 1,
      },
      {
        title: 'Design light & dark theme token system',
        description: 'Establish Deep Teal, Mint, Amber, and Rose semantic CSS variables for Tailwind v4.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.DONE,
        createdDaysAgo: 38,
        dueOffsetDays: -31,
        assigneeIndexes: [2, 4],
        creatorIndex: 0,
      },
      {
        title: 'Build drag-and-drop Kanban board',
        description: 'Wire @dnd-kit sensors, smooth DragOverlay, and gap-based task positioning.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        createdDaysAgo: 34,
        dueOffsetDays: -27,
        assigneeIndexes: [4, 10],
        creatorIndex: 0,
      },
      {
        title: 'Socket.IO room authorization audit',
        description: 'Ensure unauthorized users cannot subscribe to private board rooms or presence.',
        priority: TaskPriority.URGENT,
        status: TaskStatus.DONE,
        createdDaysAgo: 28,
        dueOffsetDays: -21,
        assigneeIndexes: [1, 3],
        creatorIndex: 1,
      },
      {
        title: 'Upgrade Share modal with user directory',
        description: 'Add debounced, scroll-paginated user search and 12 granular permission toggles.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        createdDaysAgo: 19,
        dueOffsetDays: -12,
        assigneeIndexes: [0, 4],
        creatorIndex: 0,
      },
      {
        title: 'QA regression on granular RBAC matrix',
        description: 'Verify 403 responses for CREATE, EDIT, CHANGE_STATUS, DELETE, MOVE, and REPORTS.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.IN_REVIEW,
        createdDaysAgo: 12,
        dueOffsetDays: -2, // overdue
        assigneeIndexes: [6],
        creatorIndex: 1,
      },
      {
        title: 'Optimize task board bundle chunking',
        description: 'Split Recharts, dnd-kit, forms, and lazy route chunks under 500 kB.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.IN_PROGRESS,
        createdDaysAgo: 9,
        dueOffsetDays: 0, // due today
        assigneeIndexes: [4, 7],
        creatorIndex: 0,
      },
      {
        title: 'Multi-assignee filter & workload check',
        description: 'Double-check MongoDB $unwind counts when tasks have 2-4 assigned members.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.IN_REVIEW,
        createdDaysAgo: 6,
        dueOffsetDays: 2,
        assigneeIndexes: [3, 8],
        creatorIndex: 0,
      },
      {
        title: 'Add keyboard shortcut cheatsheet modal',
        description: 'Document Ctrl+K quick search, Escape dialogs, and drag-and-drop keys.',
        priority: TaskPriority.LOW,
        status: TaskStatus.TODO,
        createdDaysAgo: 4,
        dueOffsetDays: 6,
        assigneeIndexes: [10],
        creatorIndex: 2,
      },
      {
        title: 'Prepare production Dockerfile & healthcheck',
        description: 'Verify multi-stage Node 22 Alpine build runs as non-root node user.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.TODO,
        createdDaysAgo: 2,
        dueOffsetDays: 4,
        assigneeIndexes: [7],
        creatorIndex: 1,
      },
      {
        title: 'Audit mobile drawer touch gestures',
        description: 'Verify sidebar close swipe, sticky header spacing, and table horizontal scroll.',
        priority: TaskPriority.LOW,
        status: TaskStatus.TODO,
        createdDaysAgo: 1,
        dueOffsetDays: null,
        assigneeIndexes: [],
        creatorIndex: 0,
      },
    ] satisfies SeedTaskSpec[],
  },
  {
    name: 'Mobile App v2.0',
    description: 'Cross-platform mobile roadmap, offline sync queue, and push alerts.',
    color: '#0EA5E9',
    ownerIndex: 0, // Hitiksha owns
    members: [
      { idx: 4, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 5, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 2, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 9, role: BoardRole.READ, permissions: [BoardPermission.VIEW_BOARD, BoardPermission.VIEW_REPORTS] },
      { idx: 10, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
    ],
    tasks: [
      {
        title: 'Define mobile navigation architecture',
        description: 'Finalize bottom tab bar vs drawer for Dashboard, My Tasks, Calendar, and Profile.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        createdDaysAgo: 46,
        dueOffsetDays: -40,
        assigneeIndexes: [2, 0],
        creatorIndex: 0,
      },
      {
        title: 'Prototype gesture swipe-to-complete',
        description: 'Test haptic feedback and undo snackbar on quick task completion.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.DONE,
        createdDaysAgo: 39,
        dueOffsetDays: -30,
        assigneeIndexes: [2, 4],
        creatorIndex: 2,
      },
      {
        title: 'Configure push notification tokens',
        description: 'Register FCM/APNs device tokens and map NotificationType numeric codes.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        createdDaysAgo: 31,
        dueOffsetDays: -22,
        assigneeIndexes: [5],
        creatorIndex: 0,
      },
      {
        title: 'Offline task cache & retry queue',
        description: 'Queue mutations locally when disconnected and flush safely on reconnect.',
        priority: TaskPriority.URGENT,
        status: TaskStatus.IN_PROGRESS,
        createdDaysAgo: 15,
        dueOffsetDays: -3, // overdue
        assigneeIndexes: [5, 4],
        creatorIndex: 0,
      },
      {
        title: 'Mobile live timer notification widget',
        description: 'Display active ticking task timer inside persistent OS notification tray.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.IN_REVIEW,
        createdDaysAgo: 10,
        dueOffsetDays: 0, // today
        assigneeIndexes: [10],
        creatorIndex: 5,
      },
      {
        title: 'Biometric FaceID / Fingerprint unlock',
        description: 'Optional lock toggle under Profile & Security settings.',
        priority: TaskPriority.LOW,
        status: TaskStatus.TODO,
        createdDaysAgo: 7,
        dueOffsetDays: 8,
        assigneeIndexes: [5],
        creatorIndex: 0,
      },
      {
        title: 'App Store & Play Store screenshots',
        description: 'Generate dark and light theme showcase frames featuring Analytics & Kanban.',
        priority: TaskPriority.LOW,
        status: TaskStatus.TODO,
        createdDaysAgo: 3,
        dueOffsetDays: 12,
        assigneeIndexes: [2, 9],
        creatorIndex: 9,
      },
    ] satisfies SeedTaskSpec[],
  },
  {
    name: 'Growth & Analytics',
    description: 'KPI tracking, funnel reports, CSV exports, and onboarding improvements.',
    color: '#F59E0B',
    ownerIndex: 8, // Sneha (Data Analyst) owns, Hitiksha is WRITE collaborator
    members: [
      { idx: 0, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 1, role: BoardRole.READ, permissions: [BoardPermission.VIEW_BOARD, BoardPermission.VIEW_REPORTS] },
      { idx: 7, role: BoardRole.READ, permissions: [BoardPermission.VIEW_BOARD, BoardPermission.VIEW_REPORTS] },
      { idx: 9, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
    ],
    tasks: [
      {
        title: 'Build weekly velocity cohort report',
        description: 'Compare tasks created vs completed across rolling 7d, 30d, and 90d windows.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        createdDaysAgo: 42,
        dueOffsetDays: -34,
        assigneeIndexes: [8, 0],
        creatorIndex: 8,
      },
      {
        title: 'Add CSV export for board analytics',
        description: 'Gate download button behind EXPORT_REPORTS granular permission.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.DONE,
        createdDaysAgo: 29,
        dueOffsetDays: -20,
        assigneeIndexes: [0, 8],
        creatorIndex: 8,
      },
      {
        title: 'Track signup-to-first-board funnel',
        description: 'Identify drop-off steps during new user onboarding flow.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.IN_PROGRESS,
        createdDaysAgo: 14,
        dueOffsetDays: -1, // overdue
        assigneeIndexes: [8, 9],
        creatorIndex: 8,
      },
      {
        title: 'Executive monthly PDF summary spec',
        description: 'Outline layout for leadership snapshot including overdue & time logged.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.TODO,
        createdDaysAgo: 5,
        dueOffsetDays: 5,
        assigneeIndexes: [9],
        creatorIndex: 8,
      },
      {
        title: 'Benchmark MongoDB $facet query speed',
        description: 'Verify compound indexes keep analytics response under 40ms.',
        priority: TaskPriority.LOW,
        status: TaskStatus.DONE,
        createdDaysAgo: 24,
        dueOffsetDays: -18,
        assigneeIndexes: [7, 8],
        creatorIndex: 8,
      },
    ] satisfies SeedTaskSpec[],
  },
  {
    name: 'Design System',
    description: 'Reusable UI primitives, accessibility tokens, and studio avatar library.',
    color: '#8B5CF6',
    ownerIndex: 2, // Meera (UI/UX Designer) owns, Hitiksha is READ + VIEW_REPORTS
    members: [
      {
        idx: 0,
        role: BoardRole.READ,
        permissions: [BoardPermission.VIEW_BOARD, BoardPermission.VIEW_REPORTS],
      },
      { idx: 4, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 10, role: BoardRole.WRITE, permissions: ROLE_DEFAULT_PERMISSIONS[BoardRole.WRITE] },
      { idx: 6, role: BoardRole.READ, permissions: [BoardPermission.VIEW_BOARD] },
    ],
    tasks: [
      {
        title: 'Generate 6 studio 3D preset avatars',
        description: 'Create cohesive clay/editorial portraits matching pastel card palettes.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.DONE,
        createdDaysAgo: 35,
        dueOffsetDays: -26,
        assigneeIndexes: [2, 0],
        creatorIndex: 2,
      },
      {
        title: 'Standardize notched folder-tab cards',
        description: 'Refine SVG S-curve geometry and dark mode surface contrast.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        createdDaysAgo: 26,
        dueOffsetDays: -19,
        assigneeIndexes: [2, 4],
        creatorIndex: 2,
      },
      {
        title: 'Audit WCAG AA contrast ratios',
        description: 'Check badges, muted text, and toast alerts across light and dark themes.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.IN_REVIEW,
        createdDaysAgo: 11,
        dueOffsetDays: 3,
        assigneeIndexes: [6, 10],
        creatorIndex: 2,
      },
      {
        title: 'Add compact Linear-style list tokens',
        description: 'Tighten row density, status pills, and sticky bulk-action bar spacing.',
        priority: TaskPriority.LOW,
        status: TaskStatus.DONE,
        createdDaysAgo: 8,
        dueOffsetDays: -2,
        assigneeIndexes: [10, 4],
        creatorIndex: 2,
      },
      {
        title: 'Document reusable UI primitives',
        description: 'Update ui/flow.md with props, accessibility notes, and examples.',
        priority: TaskPriority.LOW,
        status: TaskStatus.TODO,
        createdDaysAgo: 2,
        dueOffsetDays: 9,
        assigneeIndexes: [],
        creatorIndex: 2,
      },
    ] satisfies SeedTaskSpec[],
  },
] as const;

async function runSeed() {
  console.log(`Connecting to MongoDB: ${env.MONGODB_URI}`);
  await mongoose.connect(env.MONGODB_URI);

  const demoHash = await hashPassword(DEMO_PASSWORD);

  // 1. Preserve primary user pandavhitiksha@gmail.com (create only if absent).
  let primaryUser = await UserModel.findOne({ email: PRIMARY_OWNER_EMAIL });
  if (!primaryUser) {
    primaryUser = await UserModel.create({
      name: 'Hitiksha Pandav',
      email: PRIMARY_OWNER_EMAIL,
      passwordHash: demoHash,
      teamRole: TeamRole.PRODUCT_MANAGER,
      avatarUrl: PRESET_AVATARS[0],
    });
    console.log(`Created primary user: ${PRIMARY_OWNER_EMAIL}`);
  } else {
    if (!primaryUser.teamRole) {
      primaryUser.teamRole = TeamRole.PRODUCT_MANAGER;
      await primaryUser.save();
    }
    console.log(`Preserved existing user: ${PRIMARY_OWNER_EMAIL}`);
  }

  // 2. Upsert 10 realistic team members with diverse TeamRole designations.
  const teamUsers = [primaryUser];
  for (const spec of SEED_USERS) {
    let user = await UserModel.findOne({ email: spec.email });
    if (!user) {
      user = await UserModel.create({
        name: spec.name,
        email: spec.email,
        passwordHash: demoHash,
        teamRole: spec.teamRole,
        avatarUrl: spec.avatarUrl,
      });
    } else {
      user.teamRole = spec.teamRole;
      if (!user.avatarUrl) user.avatarUrl = spec.avatarUrl;
      await user.save();
    }
    teamUsers.push(user);
  }
  console.log(`Team ready: ${teamUsers.length} users total (Hitiksha + 10 seeded members).`);

  let createdBoards = 0;
  let createdTasks = 0;
  let createdComments = 0;
  let createdEntries = 0;

  // 3. Seed boards, members, tasks, comments & time entries idempotently.
  for (const [boardIdx, bSpec] of BOARD_SPECS.entries()) {
    const owner = teamUsers[bSpec.ownerIndex];
    let board = await BoardModel.findOne({ name: bSpec.name });

    if (!board) {
      board = await BoardModel.create({
        name: bSpec.name,
        description: bSpec.description,
        color: bSpec.color,
        ownerId: owner._id,
        position: (boardIdx + 2) * 1024,
      });
      createdBoards += 1;
    }

    // Ensure board members & granular permissions exist.
    for (const mSpec of bSpec.members) {
      const memberUser = teamUsers[mSpec.idx];
      if (memberUser._id.equals(owner._id)) continue;
      await BoardMemberModel.findOneAndUpdate(
        { boardId: board._id, userId: memberUser._id },
        {
          $setOnInsert: {
            role: mSpec.role,
            permissions: [...mSpec.permissions],
            invitedBy: owner._id,
          },
        },
        { upsert: true, new: true },
      );
    }

    // Seed tasks spread across last month and this month.
    for (const [taskIdx, tSpec] of bSpec.tasks.entries()) {
      const existingTask = await TaskModel.findOne({
        boardId: board._id,
        title: tSpec.title,
      });
      if (existingTask) continue;

      const assignees = tSpec.assigneeIndexes.map((idx) => teamUsers[idx]._id);
      const creator = teamUsers[tSpec.creatorIndex]._id;
      const createdAt = daysAgo(tSpec.createdDaysAgo, 9 + (taskIdx % 8));
      const updatedAt = new Date(
        Math.min(Date.now() - 30 * 60 * 1000, createdAt.getTime() + 2 * DAY_MS),
      );

      const task = await TaskModel.create({
        boardId: board._id,
        title: tSpec.title,
        description: tSpec.description,
        priority: tSpec.priority,
        status: tSpec.status,
        dueDate: tSpec.dueOffsetDays === null ? null : daysFromNow(tSpec.dueOffsetDays),
        assigneeIds: assignees,
        assigneeId: assignees[0] ?? null,
        position: (taskIdx + 1) * 1024,
        createdBy: creator,
        updatedBy: creator,
      });

      // Backdate timestamps directly so Mongoose timestamps plugin keeps historical spread.
      await TaskModel.collection.updateOne(
        { _id: task._id },
        { $set: { createdAt, updatedAt } },
      );
      createdTasks += 1;

      // Seed 1-2 comments on select tasks.
      if (taskIdx % 2 === 0 && assignees.length > 0) {
        const commenter = assignees[0];
        const commentBodies = [
          'Kicked this off — tracking progress and edge cases carefully.',
          'Updated the PR with tests. Ready for another review pass.',
          'Synced with design & QA on acceptance criteria.',
          'Verified locally across light and dark mode themes.',
        ];
        const c = await TaskCommentModel.create({
          taskId: task._id,
          boardId: board._id,
          authorId: commenter,
          body: commentBodies[taskIdx % commentBodies.length],
        });
        await TaskCommentModel.collection.updateOne(
          { _id: c._id },
          { $set: { createdAt: new Date(createdAt.getTime() + 6 * 60 * 60 * 1000) } },
        );
        createdComments += 1;
      }

      // Seed time entries across last month & this month for realistic Time Reports.
      if (assignees.length > 0 && tSpec.status !== TaskStatus.TODO) {
        for (const [aIdx, uid] of assignees.entries()) {
          const durationMinutes = 35 + ((taskIdx * 19 + aIdx * 27 + boardIdx * 11) % 140);
          const startedAt = new Date(
            Math.min(Date.now() - 2 * 60 * 60 * 1000, createdAt.getTime() + (4 + aIdx * 5) * 3600 * 1000),
          );
          const endedAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);
          const entry = await TimeEntryModel.create({
            taskId: task._id,
            boardId: board._id,
            userId: uid,
            startedAt,
            endedAt,
            durationSeconds: durationMinutes * 60,
            note: aIdx === 0 ? 'Core implementation' : 'Review & testing',
          });
          await TimeEntryModel.collection.updateOne(
            { _id: entry._id },
            { $set: { createdAt: startedAt, updatedAt: endedAt } },
          );
          createdEntries += 1;
        }
      }
    }
  }

  // 4. Seed helpful unread notifications for Hitiksha if none exist yet.
  const existingNotifs = await NotificationModel.countDocuments({
    recipientId: primaryUser._id,
  });
  if (existingNotifs === 0) {
    const webBoard = await BoardModel.findOne({ name: 'Cadence Web Platform' }).lean();
    const growthBoard = await BoardModel.findOne({ name: 'Growth & Analytics' }).lean();
    const designBoard = await BoardModel.findOne({ name: 'Design System' }).lean();

    await NotificationModel.insertMany([
      {
        recipientId: primaryUser._id,
        actorId: teamUsers[6]._id,
        type: NotificationType.TASK_COMMENT,
        title: 'New comment on "QA regression on granular RBAC matrix"',
        message: 'Verified 403 enforcement across all custom permission sets.',
        boardId: webBoard?._id ?? null,
        readAt: null,
      },
      {
        recipientId: primaryUser._id,
        actorId: teamUsers[8]._id,
        type: NotificationType.BOARD_INVITED,
        title: 'Added to "Growth & Analytics"',
        message: 'Sneha Iyer invited you with Write access.',
        boardId: growthBoard?._id ?? null,
        readAt: null,
      },
      {
        recipientId: primaryUser._id,
        actorId: teamUsers[2]._id,
        type: NotificationType.TASK_ASSIGNED,
        title: 'Assigned to "Generate 6 studio 3D preset avatars"',
        message: 'Priority: Medium • Status: Done',
        boardId: designBoard?._id ?? null,
        readAt: null,
      },
      {
        recipientId: primaryUser._id,
        actorId: teamUsers[1]._id,
        type: NotificationType.TASK_STATUS_CHANGED,
        title: 'Status updated on "Socket.IO room authorization audit"',
        message: 'In Review → Done',
        boardId: webBoard?._id ?? null,
        readAt: new Date(),
      },
    ]);
  }

  console.log('Seed complete!');
  console.log(`  Boards added:      ${createdBoards}`);
  console.log(`  Tasks added:       ${createdTasks}`);
  console.log(`  Comments added:    ${createdComments}`);
  console.log(`  Time logs added:   ${createdEntries}`);
  console.log(`  Demo password:     ${DEMO_PASSWORD} (for all 10 new @cadence.dev users)`);

  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
