import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpenText,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  Coffee,
  Compass,
  Headphones,
  Home,
  LayoutGrid,
  Lock,
  RefreshCw,
  Settings,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BloomLogo } from '../components/botanical/BotanicalIllustrations';
import { OfflineBanner } from '../components/pwa/OfflineBanner';
import { ToastContainer } from '../components/ui/ToastContainer';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { applyAppUpdate, dismissAppUpdateNotice, usePwa } from '../lib/pwa';
import { cn } from '../utils/cn';

const PRIMARY_NAV_ITEMS = [
  { to: '/dashboard', label: 'Today', icon: Home },
  { to: '/journey', label: 'Journey', icon: Compass },
  { to: '/focus', label: 'Focus', icon: Timer },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/journal', label: 'Journal', icon: BookOpenText },
];

const SECONDARY_NAV_ITEMS = [
  { to: '/room', label: 'My Room', icon: Sparkles },
  { to: '/break-room', label: 'Break Room', icon: Coffee },
  { to: '/analytics', label: 'Insights', icon: BarChart3 },
  { to: '/music', label: 'Music', icon: Headphones },
  { to: '/habits', label: 'Habits', icon: CheckSquare },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const location = useLocation();
  const {
    profile,
    companionProgression,
    security,
    lockAppNow,
    syncError,
    dismissSyncError,
    retryWorkspaceLoad,
  } = useApp();
  const { mode, enterDemoMode, supabaseConfigured } = useAuth();
  const pwa = usePwa();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!supabaseConfigured && mode === 'unauthenticated') {
      enterDemoMode();
    }
  }, [supabaseConfigured, mode, enterDemoMode]);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [moreOpen]);

  const avatarInitial = (profile.preferredName?.trim().charAt(0) || 'B').toUpperCase();
  const isFocusRoute = location.pathname.startsWith('/focus');
  const isRoomRoute = location.pathname.startsWith('/room');
  const isSecondaryActive = SECONDARY_NAV_ITEMS.some((i) =>
    location.pathname.startsWith(i.to)
  );

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col">
      <OfflineBanner />
      {pwa.needRefresh && !pwa.updateDismissed && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-[#762BEE]/25 bg-[var(--violet-soft)] px-4 py-2 text-xs text-[var(--violet-deep)]"
        >
          <div className="bloom-shell-frame flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-semibold min-w-0">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#762BEE]" />
              <span className="truncate">A new version of Bloom is ready.</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void applyAppUpdate()}
                className="inline-flex items-center gap-1 rounded-full bg-[#762BEE] px-3 py-1 text-[11px] font-bold text-[#FFF9FC] hover:bg-[#6420D6] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Refresh to update</span>
              </button>
              <button
                type="button"
                onClick={dismissAppUpdateNotice}
                aria-label="Dismiss update prompt"
                className="rounded-full p-1 hover:bg-black/5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
      {syncError && (
        <div
          role="alert"
          className="border-b border-[#FF686B]/30 bg-[var(--coral-soft)] px-4 py-2 text-xs text-[var(--coral-deep)]"
        >
          <div className="bloom-shell-frame flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-medium min-w-0">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{syncError}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={retryWorkspaceLoad}
                className="font-bold underline underline-offset-2 cursor-pointer"
              >
                Retry sync
              </button>
              <button
                type="button"
                onClick={dismissSyncError}
                aria-label="Dismiss sync warning"
                className="rounded-full p-1 hover:bg-black/5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Navigation Shell (Hidden cleanly in immersive My Room mode) */}
      {!isRoomRoute && (
        <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[var(--glass-surface)] backdrop-blur-md">
        <div className="bloom-shell-frame flex h-14 sm:h-16 items-center justify-between gap-3">
          {/* Left: Bloom Logo */}
          <Link to="/dashboard" aria-label="Bloom Home" className="shrink-0">
            <BloomLogo size="sm" />
          </Link>

          {/* Center Desktop Primary Navigation: Today | Journey | Focus | Calendar | Journal */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 rounded-full bg-[var(--bg-subtle)]/75 p-1"
          >
            {PRIMARY_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 lg:px-4 py-1.5 text-sm font-semibold transition-all',
                    isActive
                      ? 'bg-[#762BEE] text-[#FFF9FC] shadow-[0_6px_16px_-6px_rgba(118,43,238,0.55)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-strong)]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: More Menu, Level Pill, App Lock, Avatar */}
          <div className="flex items-center gap-2 shrink-0" ref={moreRef}>
            <Link
              to="/room"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--violet-soft)] px-3 py-1 text-xs font-bold text-[#762BEE] hover:opacity-90 transition-opacity"
              title="Open My Room"
            >
              <Sparkles className="h-3 w-3 text-[#FF686B]" />
              <span>Lv.{companionProgression.level}</span>
            </Link>

            {/* Secondary Navigation ("More" Dropdown on Desktop + Mobile) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-label="More pages menu"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                  isSecondaryActive || moreOpen
                    ? 'bg-[#762BEE] text-[#FFF9FC] shadow-[0_6px_16px_-6px_rgba(118,43,238,0.5)]'
                    : 'bg-[var(--bg-subtle)]/80 text-[var(--text-secondary)] hover:text-[var(--text-strong)]'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>More</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform',
                    moreOpen && 'rotate-180'
                  )}
                />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 shadow-[var(--shadow-editorial)] z-50 space-y-1"
                >
                  {SECONDARY_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-colors',
                            isActive
                              ? 'bg-[#762BEE] text-[#FFF9FC]'
                              : 'text-[var(--text-strong)] hover:bg-[var(--bg-subtle)]'
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>

            {security.appPinHash && (
              <button
                type="button"
                onClick={lockAppNow}
                aria-label="Lock Bloom"
                title="Lock Bloom"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}

            <NavLink
              to="/settings"
              aria-label="Profile & Personalization"
              title={`${profile.preferredName} · Settings & Wallpapers`}
              className={({ isActive }) =>
                cn(
                  'flex h-9 w-9 items-center justify-center rounded-full bg-[#762BEE] text-sm font-bold text-[#FFF9FC] shadow-sm transition-transform hover:scale-105',
                  isActive && 'ring-2 ring-[#FF686B] ring-offset-2 ring-offset-[var(--bg-canvas)]'
                )
              }
            >
              {avatarInitial}
            </NavLink>
          </div>
        </div>
      </header>
      )}

      {/* Main Content Area: Full Viewport on Room & Focus Modes; Balanced ~95% Desktop Container Elsewhere */}
      <main
        className={cn(
          'flex-1 min-w-0',
          isRoomRoute
            ? 'w-full h-dvh overflow-hidden'
            : isFocusRoute
              ? 'w-full pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0'
              : 'py-5 sm:py-7 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10'
        )}
      >
        <div className={cn('min-w-0', !isFocusRoute && !isRoomRoute && 'bloom-shell-frame', isRoomRoute && 'h-full w-full')}>
          <Outlet />
        </div>
      </main>

      {/* Mobile Primary 5-Tab Bottom Navigation (Hidden cleanly in immersive My Room mode) */}
      {!isRoomRoute && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-warm)] bg-[var(--glass-surface)] backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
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
                    'flex flex-col items-center justify-center gap-1 rounded-2xl my-1 transition-colors min-w-0',
                    isActive
                      ? 'text-[var(--violet-deep)] font-bold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-strong)]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-7 w-10 items-center justify-center rounded-full transition-colors',
                        isActive && 'bg-[#762BEE]/14'
                      )}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                    </span>
                    <span className="text-[10px] leading-none truncate max-w-full px-0.5">
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
      )}

      <ToastContainer />
    </div>
  );
}
