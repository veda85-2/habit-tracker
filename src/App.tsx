import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { BotanicalMark } from './components/botanical/BotanicalIllustrations';
import { InAppReminderOverlay } from './components/reminders/InAppReminderOverlay';
import { LockScreen } from './components/security/LockScreen';
import { AppProvider } from './contexts/AppContext';
import { AuthProvider } from './contexts/AuthContext';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';

const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const OfflinePage = lazy(() =>
  import('./pages/OfflinePage').then((m) => ({ default: m.OfflinePage }))
);
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('./pages/auth/SignupPage').then((m) => ({ default: m.SignupPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const VerifyEmailPage = lazy(() =>
  import('./pages/auth/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage }))
);
const AuthCallbackPage = lazy(() =>
  import('./pages/auth/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const JourneyPage = lazy(() =>
  import('./pages/JourneyPage').then((m) => ({ default: m.JourneyPage }))
);
const MyRoomPage = lazy(() =>
  import('./pages/MyRoomPage').then((m) => ({ default: m.MyRoomPage }))
);
const BreakRoomPage = lazy(() =>
  import('./pages/BreakRoomPage').then((m) => ({ default: m.BreakRoomPage }))
);
const MusicPage = lazy(() =>
  import('./pages/MusicPage').then((m) => ({ default: m.MusicPage }))
);
const HabitsPage = lazy(() =>
  import('./pages/HabitsPage').then((m) => ({ default: m.HabitsPage }))
);
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const FocusPage = lazy(() =>
  import('./pages/FocusPage').then((m) => ({ default: m.FocusPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const JournalPage = lazy(() =>
  import('./pages/JournalPage').then((m) => ({ default: m.JournalPage }))
);
const ProfileSettingsPage = lazy(() =>
  import('./pages/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage }))
);

function PageFallback() {
  return (
    <div className="min-h-[60dvh] flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
      <BotanicalMark className="h-10 w-10 animate-pulse" />
      <p className="font-editorial text-sm">Opening your pages...</p>
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute routeKind="onboarding">
                      <OnboardingPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/offline" element={<OfflinePage />} />

                {/* Auth Routes */}
                <Route path="/auth/login" element={<LoginPage />} />
                <Route path="/auth/signup" element={<SignupPage />} />
                <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
                <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />

                {/* Protected App Shell */}
                <Route
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/journey" element={<JourneyPage />} />
                  <Route path="/room" element={<MyRoomPage />} />
                  <Route path="/break-room" element={<BreakRoomPage />} />
                  <Route path="/music" element={<MusicPage />} />
                  <Route path="/habits" element={<HabitsPage />} />
                  <Route path="/calendar" element={<CalendarPage />} />
                  <Route path="/focus" element={<FocusPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/journal" element={<JournalPage />} />
                  <Route path="/settings" element={<ProfileSettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            <InAppReminderOverlay />
            <LockScreen />
          </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
