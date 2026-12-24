# Cadence — Collaborative Task Board Platform

**Cadence** is a full-stack, real-time collaborative task management SaaS application built with **TypeScript, React, Vite, Express, MongoDB, Redis, and Socket.IO**.

Designed with clean modular architecture, strict backend security, granular numeric permissions, multi-assignee workflows, live board synchronization, and a polished dual-theme (light/dark) UI inspired by modern workspace tools like Linear, Asana, and Scopeboard.

---

## Key Highlights

- **Standalone Split Architecture:** Strictly separated `backend/` (Express + TypeScript + MongoDB + Redis + Socket.IO) and `frontend/` (React 18 + Vite + TypeScript + Tailwind CSS v4).
- **Secure Authentication & Session Rotation:**
  - Short-lived JWT access tokens (`1d`, memory-only on client) paired with `httpOnly` refresh cookies (`2d`) stored in **Redis** with reuse-detection family revocation.
  - Strong password validation regex on both client and server, bcrypt hashing, forgot/reset password flow, and single-flight client refresh.
  - Optional **AES-256-GCM payload encryption** on `/api/v1` JSON requests/responses (skips `FormData` uploads & health probes).
- **Boards, Tasks & Multi-Assignee Support:**
  - Full CRUD for boards and tasks with numeric status (`Todo`, `In Progress`, `In Review`, `Done`) and priority (`Low`, `Medium`, `High`, `Urgent`) enums.
  - **Multi-assignee tasks** (`assigneeIds[]`) with overlapping avatar stacks (`+N` overflow + tooltips) and a searchable multi-select picker.
  - **Board (Kanban), List (grouped + Select All + Bulk Update), and Analytics** unified tabs.
  - Drag-and-drop task reordering inside boards and cross-board moves using `@dnd-kit` with gap-based float ordering.
  - Search by title and filter by priority, status, due date (`Overdue`, `Today`, `This week`, `Upcoming`, `No due date`), and assignee.
- **Granular RBAC & Searchable Sharing:**
  - Searchable, scroll-paginated user directory (`GET /api/v1/users/search`) — no manual email typing required.
  - **12 real, backend-enforced numeric permissions** grouped into *Board*, *Tasks*, *Analytics & Reports*, and *Collaboration* with `Read` / `Write` quick presets and custom per-member toggles.
  - Dual-board `MOVE_TASK` validation when dragging tasks across boards; board deletion remains strictly `OWNER`-only.
- **Analytics & Reports:**
  - Date-range-scoped MongoDB `$facet` aggregations (protecting the database from unbounded scans).
  - Recharts visualizations: Daily Velocity Area Trend, Status Donut, Priority Breakdown, Multi-Assignee Workload, and Board Comparison.
  - **CSV Export** gated by `EXPORT_REPORTS`.
- **Real-Time Collaboration:**
  - Socket.IO room authorization, instant board/task/member/permission broadcasts, presence avatar stack, and an Instagram-style live status dot (green/amber/rose) on the top-right profile menu.
- **Profile Management & Studio Avatars:**
  - Update display name, change password (with show/hide eye toggle, live rule note, and Redis session revocation), and upload custom avatars (`multer` memory storage, 2 MB limit, MIME + **magic-byte validation**, automatic old-file cleanup).
  - Includes **6 built-in studio preset avatars** with a default assigned automatically on signup.
- **Built-in Folder Documentation:** Every source folder contains a concise `flow.md` explaining its purpose, files, and execution flow.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client["frontend/ (React + Vite + TS)"]
    UI["Pages & Reusable UI"]
    RQ["TanStack Query + Axios"]
    CryptoF["Web Crypto AES-256-GCM"]
    SIOF["Socket.IO Client"]
  end

  subgraph Server["backend/ (Express + TS)"]
    API["/api/v1 REST Modules"]
    Enc["Payload Crypto Middleware"]
    Auth["JWT + RBAC + 12 Permissions"]
    SIOS["Socket.IO Server"]
    Static["/uploads/avatars Static"]
  end

  DB[("MongoDB 8")]
  Cache[("Redis 5+ / 7+")]

  UI --> RQ --> CryptoF --> API
  UI --> SIOF --> SIOS
  API --> Enc --> Auth --> DB
  Auth --> Cache
  API --> Static
  API --> SIOS
```

---

## Repository Structure

```text
MERN_Interview/
├── AGENTS.md                  # Primary engineering rules & coding standards
├── README.md                  # Project overview, setup, API & deployment guide
├── backend/                   # Independent Express + TypeScript API
│   ├── Dockerfile             # Multi-stage production container (non-root)
│   ├── .env.example
│   └── src/
│       ├── config/            # env, logger, MongoDB & Redis clients
│       ├── constants/         # Numeric enums & lookup maps (single source of truth)
│       ├── middleware/        # authenticate, validate, payloadEncryption, errorHandler
│       ├── models/            # Mongoose schemas (User, Board, BoardMember, Task, ResetToken)
│       ├── modules/
│       │   ├── auth/          # Signup, login, Redis refresh, logout, forgot/reset
│       │   ├── profile/       # Name, avatar upload/presets, change password
│       │   ├── users/         # Paginated searchable user directory
│       │   ├── boards/        # Board CRUD & resolveBoardAccess()
│       │   ├── tasks/         # Multi-assignee CRUD, filters, bulk update, gap move
│       │   ├── members/       # Sharing & 12 granular permission toggles
│       │   ├── dashboard/     # Workspace KPI summary
│       │   └── reports/       # Bounded $facet analytics & multi-assignee workload
│       ├── realtime/          # Socket.IO server, room auth & presence tracking
│       ├── routes/            # /health, /ready & /api/v1 mounts
│       └── utils/             # AppError, crypto, payloadCrypto, validators, email
└── frontend/                  # Independent React + Vite + TypeScript SPA
    ├── vercel.json            # SPA rewrite & avatar cache headers
    ├── .env.example
    ├── public/avatars/        # 6 studio preset character avatars
    └── src/
        ├── components/        # Reusable UI primitives, feedback dialogs & AppShell
        ├── constants/         # Mirror numeric enums & UI metadata
        ├── features/          # Feature slices (auth, boards, tasks, members, reports, profile, realtime)
        ├── lib/               # Axios client, Web Crypto AES-GCM, cn()
        ├── styles/            # Tailwind v4 theme tokens (light & dark)
        └── utils/             # Granular UI permission gating helpers
```

> Each source folder includes a concise `flow.md` documenting its responsibilities and data flow.

---

## Numeric Enums & Granular Permission Matrix

Fixed values are stored in MongoDB as **numeric enum codes** (never raw strings):

| Enum | Values |
|---|---|
| `BoardRole` | `READ = 1`, `WRITE = 2`, `OWNER = 3` |
| `TaskPriority` | `LOW = 1`, `MEDIUM = 2`, `HIGH = 3`, `URGENT = 4` |
| `TaskStatus` | `TODO = 1`, `IN_PROGRESS = 2`, `IN_REVIEW = 3`, `DONE = 4` |
| `DueDateFilter` | `ALL = 0`, `OVERDUE = 1`, `TODAY = 2`, `THIS_WEEK = 3`, `UPCOMING = 4`, `NO_DATE = 5` |

### `BoardPermission` Codes (12 Enforced Permissions)

| Group | Code | Permission | Default Read | Default Write | Owner |
|---|---:|---|:---:|:---:|:---:|
| Board | `1` | `VIEW_BOARD` *(locked)* | Yes | Yes | Yes |
| Board | `8` | `EDIT_BOARD` | No | No | Yes |
| Tasks | `2` | `CREATE_TASK` | No | Yes | Yes |
| Tasks | `3` | `EDIT_TASK` | No | Yes | Yes |
| Tasks | `12` | `CHANGE_STATUS` | No | Yes | Yes |
| Tasks | `4` | `DELETE_TASK` | No | Yes | Yes |
| Tasks | `5` | `MOVE_TASK` | No | Yes | Yes |
| Tasks | `9` | `ASSIGN_TASKS` | No | Yes | Yes |
| Tasks | `10` | `BULK_UPDATE_TASKS` | No | Yes | Yes |
| Analytics | `6` | `VIEW_REPORTS` | No | Yes | Yes |
| Analytics | `11` | `EXPORT_REPORTS` | No | Yes | Yes |
| Collaboration | `7` | `MANAGE_MEMBERS` | No | No | Yes |
| Board *(exclusive)* | — | **Delete Board** | No | No | **Owner only** |

---

## API Reference (Base: `/api/v1`)

| Module | Method & Path | Description |
|---|---|---|
| **Health** | `GET /health`, `GET /ready` | Liveness & MongoDB readiness probes |
| **Auth** | `POST /auth/signup`, `POST /auth/login` | Register / sign in (sets `httpOnly` refresh cookie) |
| **Auth** | `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Rotate Redis refresh token / sign out / session check |
| **Auth** | `POST /auth/forgot-password`, `POST /auth/reset-password` | Single-use hashed reset token workflow |
| **Profile** | `GET /profile`, `PATCH /profile` | Fetch profile / update display name |
| **Profile** | `POST /profile/avatar`, `PATCH /profile/avatar/preset`, `DELETE /profile/avatar` | Upload custom image / select preset / remove avatar |
| **Profile** | `PATCH /profile/password` | Change password & revoke other Redis sessions |
| **Users** | `GET /users/search?q=&page=1&limit=10&excludeBoardId=` | Paginated teammate search for sharing |
| **Boards** | `GET /boards`, `POST /boards`, `GET /boards/:boardId`, `PATCH /boards/:boardId`, `DELETE /boards/:boardId` | Board CRUD (strictly scoped & permission-gated) |
| **Members** | `GET /boards/:boardId/members`, `POST /boards/:boardId/members`, `PATCH /boards/:boardId/members/:userId`, `DELETE /boards/:boardId/members/:userId` | Collaborator list, invite, custom permissions, remove |
| **Tasks** | `GET /tasks`, `GET /boards/:boardId/tasks`, `POST /boards/:boardId/tasks` | Filtered task lists & multi-assignee creation |
| **Tasks** | `GET /tasks/:taskId`, `PATCH /tasks/:taskId`, `DELETE /tasks/:taskId` | Single task CRUD (granular permission checks) |
| **Tasks** | `PATCH /tasks/bulk`, `PATCH /tasks/:taskId/move` | Atomic bulk update & dual-board reorder/move |
| **Dashboard** | `GET /dashboard/summary` | Total, completed, overdue, and breakdown KPIs |
| **Reports** | `GET /reports/analytics?boardId=&from=&to=` | Bounded date-range analytics & workload report |

All responses use a consistent envelope:
- Success: `{ "success": true, "data": { ... } }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details?": [...], "requestId": "..." } }`

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20` (tested on `v26.13.1`)
- **MongoDB** running locally on `127.0.0.1:27017` (or MongoDB Atlas URI)
- **Redis** running locally on `127.0.0.1:6379` (compatible with Redis 5.x, 6.x, 7.x+)

### 1. Backend
```bash
cd backend
cp .env.example .env      # edit secrets/URIs as needed
npm install
npm run dev               # http://localhost:5000 (auto-reloads via tsx watch)
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env      # defaults work with local Vite proxy
npm install
npm run dev               # http://localhost:5173
```

> **Note:** When using the Vite dev proxy on `http://localhost:5173`, keep `PAYLOAD_ENCRYPTION_KEY` identical in `backend/.env` and `frontend/.env` whenever `PAYLOAD_ENCRYPTION_ENABLED=true`.

---

## Verification & Scripts

### Backend
```bash
cd backend
npm run typecheck         # TypeScript strict check
npm run build             # Compile to dist/
npm test                  # Vitest integration suite (10 suites / 53 tests)
```
Test suites use `mongodb-memory-server` and an in-memory refresh token fallback so tests run cleanly without touching local databases:
- `auth.test.ts` (9), `boards.test.ts` (7), `task.test.ts` (9), `member.test.ts` (7), `report.test.ts` (5), `profile.test.ts` (5), `user.test.ts` (4), `payloadCrypto.test.ts` (3), `socket.test.ts` (2), `health.test.ts` (2).

### Frontend
```bash
cd frontend
npm run typecheck         # TypeScript strict check
npm run build             # Code-split production bundle in dist/
npm run preview           # Preview production build locally
```

---

## Deployment Guide

### Backend (Render / Railway / Docker)
1. Deploy `backend/` using the included [Dockerfile](backend/Dockerfile) or Node build command (`npm ci && npm run build`, start `npm start`).
2. Provision **MongoDB Atlas** (`MONGODB_URI`) and **Upstash Redis / Redis Cloud** (`REDIS_URL`).
3. Set production environment variables:
   - `NODE_ENV=production`
   - `CLIENT_ORIGIN=https://your-frontend.vercel.app`
   - Strong random `JWT_ACCESS_SECRET` (32+ chars) and matching `PAYLOAD_ENCRYPTION_KEY`
4. Verify health checks: `GET /health` and `GET /ready`.
5. *Note on avatar uploads:* Local disk (`UPLOAD_DIR=uploads`) is ideal for local/VM/persistent-volume deployments. On ephemeral containers (like Render free tier), mount a persistent disk or swap `saveAvatarBuffer()` in `backend/src/modules/profile/avatarUpload.middleware.ts` for Cloudinary / AWS S3.

### Frontend (Vercel / Netlify)
1. Import `frontend/` as the root directory (includes [vercel.json](frontend/vercel.json) for SPA routing & avatar caching).
2. Set environment variables:
   - `VITE_API_URL=https://your-backend-domain/api/v1`
   - `VITE_SOCKET_URL=https://your-backend-domain`
   - `VITE_PAYLOAD_ENCRYPTION_ENABLED=true`
   - `VITE_PAYLOAD_ENCRYPTION_KEY=<same key as backend>`
3. Build command: `npm run build` • Output directory: `dist`.

---

## License
Built as a production-grade full-stack technical assignment. Free to explore, run, and evaluate.
