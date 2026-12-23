import { useEffect } from 'react';
import {
  BarChart3,
  BookOpenText,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Home,
  Lock,
  Timer,
  User,
} from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { BloomLogo } from '../components/botanical/BotanicalIllustrations';
import { OfflineBanner } from '../components/pwa/OfflineBanner';
import { ToastContainer } from '../components/ui/ToastContainer';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../utils/cn';

const PRIMARY_NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/focus', label: 'Focus', icon: Timer },
  { to: '/analytics', label: 'Insights', icon: BarChart3 },
  { to: '/settings', label: 'Profile', icon: User },
];

const SECONDARY_NAV_ITEMS = [
  { to: '/habits', label: 'Habits', icon: CheckSquare },
  { to: '/journal', label: 'Journal', icon: BookOpenText },
];

export function AppLayout() {
  const { sidebarCollapsed, setSidebarCollapsed, security, lockAppNow } = useApp();
  const { isDemoMode, mode, enterDemoMode, supabaseConfigured } = useAuth();

  useEffect(() => {
    if (!supabaseConfigured && mode === 'unauthenticated') {
      enterDemoMode();
    }
  }, [supabaseConfigured, mode, enterDemoMode]);

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] paper-grain flex flex-col">
      <OfflineBanner />

      <div className="flex flex-1 min-w-0">
        {/* Compact Collapsible Desktop Sidebar */}
        <aside
          aria-label="Primary navigation"
          className={cn(
            'hidden md:flex flex-col shrink-0 border-r border-[var(--border-warm)]/70 bg-[var(--bg-card)]/75 transition-all duration-200 sticky top-0 h-dvh z-30',
            sidebarCollapsed ? 'w-[72px]' : 'w-56'
          )}
        >
          <div
            className={cn(
              'flex items-center px-4 h-15',
              sidebarCollapsed ? 'justify-center' : 'justify-between'
            )}
          >
            <Link to="/dashboard" aria-label="Bloom Home">
              <BloomLogo collapsed={sidebarCollapsed} size="sm" />
            </Link>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                aria-label="Collapse sidebar"
                className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
          </div>

          {sidebarCollapsed && (
            <div className="flex justify-center pb-2">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      sidebarCollapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-[var(--sage-soft)] text-[var(--sage-deep)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}

            <div className="my-3 border-t border-[var(--border-warm)]/60" />

            {SECONDARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      sidebarCollapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-[var(--rose-soft)] text-[var(--rose-deep)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>

          <div className="p-3 border-t border-[var(--border-warm)]/60 flex items-center justify-between gap-2">
            {!sidebarCollapsed ? (
              <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                {isDemoMode ? 'Demo Workspace' : 'Bloom'}
              </span>
            ) : (
              <span className="mx-auto h-2 w-2 rounded-full bg-[var(--sage)]" title="Demo Workspace" />
            )}

            {security.appPinHash && (
              <button
                type="button"
                onClick={lockAppNow}
                title="Lock Bloom"
                aria-label="Lock Bloom"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Minimal Mobile Top Bar */}
          <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border-warm)]/70 bg-[var(--bg-canvas)]/92 backdrop-blur-xs px-3.5 h-13">
            <Link to="/dashboard" aria-label="Bloom Home">
              <BloomLogo size="sm" />
            </Link>

            <div className="flex items-center gap-1.5">
              <Link
                to="/habits"
                aria-label="Habit studio"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-strong)]"
              >
                <CheckSquare className="h-3 w-3 text-[var(--sage-deep)]" />
                <span>Habits</span>
              </Link>
              <Link
                to="/journal"
                aria-label="Open Journal"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-strong)]"
              >
                <BookOpenText className="h-3 w-3 text-[var(--rose-deep)]" />
                <span>Journal</span>
              </Link>
              {security.appPinHash && (
                <button
                  type="button"
                  onClick={lockAppNow}
                  aria-label="Lock Bloom"
                  className="rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] p-1.5 text-[var(--text-secondary)] cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </header>

          {/* Page Outlet */}
          <main className="flex-1 min-w-0 px-4 py-5 sm:px-6 sm:py-7 lg:px-10 lg:py-8 pb-24 md:pb-10">
            <div className="mx-auto w-full max-w-5xl min-w-0">
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation (Home, Calendar, Focus, Insights, Profile) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-warm)]/80 bg-[var(--bg-card)]/96 backdrop-blur-xs pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-15 px-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 rounded-xl my-1 transition-colors min-w-0',
                    isActive
                      ? 'text-[var(--sage-deep)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-strong)]'
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span className="text-[10px] leading-none truncate max-w-full px-0.5">
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <ToastContainer />
    </div>
  );
}
