import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './features/auth/AuthContext';
import { GuestRoute, ProtectedRoute } from './features/auth/AuthGuards';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { LoginPage } from './features/auth/LoginPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { SignupPage } from './features/auth/SignupPage';
import { SocketProvider } from './features/realtime/SocketContext';

// Lazy-load heavier authenticated workspace screens for smaller initial bundles.
const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const BoardDetailPage = lazy(() =>
  import('./features/boards/BoardDetailPage').then((m) => ({ default: m.BoardDetailPage })),
);
const ReportsPage = lazy(() =>
  import('./features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const ProfilePage = lazy(() =>
  import('./features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const MyTasksPage = lazy(() =>
  import('./features/workspace/MyTasksPage').then((m) => ({ default: m.MyTasksPage })),
);
const CalendarPage = lazy(() =>
  import('./features/workspace/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const TimeLogsPage = lazy(() =>
  import('./features/workspace/TimeLogsPage').then((m) => ({ default: m.TimeLogsPage })),
);
const ActivityPage = lazy(() =>
  import('./features/workspace/ActivityPage').then((m) => ({ default: m.ActivityPage })),
);
const TeamPage = lazy(() =>
  import('./features/workspace/TeamPage').then((m) => ({ default: m.TeamPage })),
);

function PageLoader() {
  return (
    <div className="flex h-screen items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-muted)]">
      <div className="flex items-center gap-2.5 text-sm font-medium">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand)] border-t-transparent" />
        Loading Cadence...
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" richColors closeButton />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              <Route element={<ProtectedRoute />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/my-tasks" element={<MyTasksPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/time-logs" element={<TimeLogsPage />} />
                <Route path="/activity" element={<ActivityPage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/boards/:boardId" element={<BoardDetailPage />} />
                <Route path="/boards/:boardId/reports" element={<ReportsPage />} />
                <Route path="/reports" element={<Navigate to="/" replace />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
