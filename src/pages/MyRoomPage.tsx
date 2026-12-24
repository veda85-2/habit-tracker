import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Compass,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MessageCircleHeart,
  RefreshCw,
  Settings,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProgressiveStudyRoom } from '../components/room/ProgressiveStudyRoom';
import { Button } from '../components/ui/Button';
import { useApp } from '../contexts/AppContext';
import { calculateOverallStreaks } from '../services/analyticsService';
import {
  PROGRESSIVE_ROOM_STAGES,
  PROGRESSIVE_ROOM_THEMES,
  buildRoomCompanionMessages,
  type ProgressiveRoomHotspotId,
} from '../services/roomProgression';
import { WALLPAPER_CATALOG } from '../services/wallpaperCatalog';
import type { WallpaperThemeId } from '../types';
import { cn } from '../utils/cn';
import { fromDateKey } from '../utils/date';

type ActiveRoomPanel = null | 'bookshelf' | 'window' | 'plant' | 'character';

export function MyRoomPage() {
  const navigate = useNavigate();
  const {
    profile,
    habits,
    completions,
    goals,
    todayKey,
    roomProgression,
    updateWallpaper,
    showToast,
  } = useApp();

  const [activePanel, setActivePanel] = useState<ActiveRoomPanel>(null);
  const [showAllLabels, setShowAllLabels] = useState<boolean>(false);
  const [messageIndex, setMessageIndex] = useState<number>(0);

  const referenceDate = useMemo(() => fromDateKey(todayKey), [todayKey]);

  const streaks = useMemo(
    () => calculateOverallStreaks(habits, completions, referenceDate),
    [habits, completions, referenceDate]
  );

  const companionMessages = useMemo(
    () =>
      buildRoomCompanionMessages({
        preferredName: profile.preferredName,
        companionName: profile.companionName,
        progression: roomProgression,
        currentHour: new Date().getHours(),
        currentStreak: streaks.currentStreak,
      }),
    [
      profile.preferredName,
      profile.companionName,
      roomProgression,
      streaks.currentStreak,
    ]
  );

  const activeMessage =
    companionMessages[messageIndex % Math.max(1, companionMessages.length)] ??
    'Small steps create lasting growth.';

  const activeGoalCount = useMemo(
    () => goals.filter((g) => g.status === 'active').length,
    [goals]
  );

  const currentThemeDef = PROGRESSIVE_ROOM_THEMES[profile.roomTheme];
  const stageMeta = PROGRESSIVE_ROOM_STAGES[roomProgression.unlockedStage];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activePanel !== null) {
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePanel]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  const handleHotspotActivate = (id: ProgressiveRoomHotspotId) => {
    switch (id) {
      case 'laptop':
        navigate('/focus');
        return;
      case 'diary':
        navigate('/journal');
        return;
      case 'calendar':
        navigate('/calendar');
        return;
      case 'bookshelf':
        setActivePanel((prev) => (prev === 'bookshelf' ? null : 'bookshelf'));
        return;
      case 'window':
        setActivePanel((prev) => (prev === 'window' ? null : 'window'));
        return;
      case 'plant':
        setActivePanel((prev) => (prev === 'plant' ? null : 'plant'));
        return;
      case 'character':
        setActivePanel((prev) => {
          if (prev === 'character') {
            setMessageIndex((idx) => idx + 1);
            return 'character';
          }
          return 'character';
        });
        return;
    }
  };

  const handleSelectWallpaper = async (themeId: Exclude<WallpaperThemeId, 'custom'>) => {
    await updateWallpaper({
      ...profile.wallpaper,
      activeWallpaperId: themeId,
    });
    const picked = WALLPAPER_CATALOG.find((w) => w.id === themeId);
    showToast({
      title: `Window view: ${picked?.name ?? 'Updated'}`,
      variant: 'sage',
    });
  };

  return (
    <div
      data-dark="true"
      className="relative h-dvh w-full overflow-hidden bg-[#160D30] text-[#FFF9FC]"
      style={{
        ['--text-strong' as string]: '#FFF9FC',
        ['--text-primary' as string]: '#F2E8FF',
        ['--text-secondary' as string]: '#CBB9EC',
        ['--text-muted' as string]: '#9D8DC5',
        ['--bg-card' as string]: '#27174A',
        ['--bg-subtle' as string]: '#342060',
        ['--border-warm' as string]: 'rgba(232, 217, 255, 0.22)',
      }}
    >
      {/* Full-Viewport Progressive Anime Room Scene */}
      <ProgressiveStudyRoom
        roomTheme={profile.roomTheme}
        stage={roomProgression.unlockedStage}
        companionName={profile.companionName}
        wallpaper={profile.wallpaper}
        animationsEnabled={profile.animationsEnabled}
        showAllLabels={showAllLabels}
        activeHotspot={activePanel}
        onHotspotActivate={handleHotspotActivate}
      />

      {/* Minimal Floating Top Navigation */}
      <header className="pointer-events-none fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4">
        <div className="pointer-events-auto flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back to dashboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#160D30]/58 border border-[#FFF9FC]/18 text-[#FFF9FC]/90 hover:bg-[#160D30]/82 hover:text-[#FFF9FC] backdrop-blur-md transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setActivePanel((p) => (p === 'plant' ? null : 'plant'))}
            aria-label={`Stage ${roomProgression.unlockedStage} · ${stageMeta.title}`}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-[#160D30]/58 border border-[#FFF9FC]/18 px-3 py-1.5 text-xs font-semibold text-[#FFF9FC]/95 hover:bg-[#160D30]/82 backdrop-blur-md transition-colors cursor-pointer"
          >
            <span className="truncate max-w-[110px] sm:max-w-none">{currentThemeDef.name}</span>
            <span className="text-[#FFF9FC]/45" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFE3A6] whitespace-nowrap shrink-0">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Stage {roomProgression.unlockedStage}</span>{' '}
              <span className="hidden sm:inline font-medium text-[#E8D9FF]">
                · {stageMeta.title}
              </span>
            </span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAllLabels((v) => !v)}
            aria-pressed={showAllLabels}
            aria-label={showAllLabels ? 'Hide object labels' : 'Show object labels'}
            title={showAllLabels ? 'Hide labels' : 'Show labels'}
            className={cn(
              'flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-full border backdrop-blur-md transition-colors cursor-pointer text-xs font-medium',
              showAllLabels
                ? 'bg-[#762BEE]/85 border-[#FFF9FC]/30 text-[#FFF9FC]'
                : 'bg-[#160D30]/58 border-[#FFF9FC]/18 text-[#FFF9FC]/85 hover:bg-[#160D30]/82 hover:text-[#FFF9FC]'
            )}
          >
            {showAllLabels ? (
              <EyeOff className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Eye className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline whitespace-nowrap">
              {showAllLabels ? 'Hide labels' : 'Show labels'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/settings?tab=personalization')}
            aria-label="Room settings"
            title="Room settings"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#160D30]/58 border border-[#FFF9FC]/18 text-[#FFF9FC]/90 hover:bg-[#160D30]/82 hover:text-[#FFF9FC] backdrop-blur-md transition-colors cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Bookshelf Panel -> Journey & Analytics */}
      {activePanel === 'bookshelf' && (
        <div
          role="dialog"
          aria-label="Journey and Analytics"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,420px)] rounded-3xl border border-[#E8D9FF]/25 bg-[#1B0F38]/94 p-5 backdrop-blur-xl shadow-2xl space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#CBB9EC]">
                Bookshelf
              </p>
              <h2 className="font-editorial text-lg font-bold text-[#FFF9FC]">
                Journey &amp; Insights
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label="Close bookshelf panel"
              className="rounded-full p-1 text-[#CBB9EC] hover:bg-[#FFF9FC]/12 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/journey')}
              className="rounded-2xl border border-[#E8D9FF]/18 bg-[#2A1952]/75 p-3.5 text-left hover:border-[#762BEE] transition-colors cursor-pointer space-y-1"
            >
              <Compass className="h-4 w-4 text-[#FF686B]" />
              <p className="text-sm font-bold text-[#FFF9FC]">My Journey</p>
              <p className="text-[11px] text-[#CBB9EC]">
                {activeGoalCount} active goal{activeGoalCount === 1 ? '' : 's'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/analytics')}
              className="rounded-2xl border border-[#E8D9FF]/18 bg-[#2A1952]/75 p-3.5 text-left hover:border-[#762BEE] transition-colors cursor-pointer space-y-1"
            >
              <BarChart3 className="h-4 w-4 text-[#B794FF]" />
              <p className="text-sm font-bold text-[#FFF9FC]">Analytics</p>
              <p className="text-[11px] text-[#CBB9EC]">
                {streaks.currentStreak}d current streak
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Window Panel -> Wallpaper Customization */}
      {activePanel === 'window' && (
        <div
          role="dialog"
          aria-label="Window Wallpaper Customization"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,440px)] rounded-3xl border border-[#E8D9FF]/25 bg-[#1B0F38]/94 p-5 backdrop-blur-xl shadow-2xl space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-[#FF686B]" />
              <div>
                <h2 className="font-editorial text-lg font-bold text-[#FFF9FC]">
                  Window Scenery
                </h2>
                <p className="text-[11px] text-[#CBB9EC]">
                  Adjust your atmospheric mood or open full wallpaper settings.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label="Close window panel"
              className="rounded-full p-1 text-[#CBB9EC] hover:bg-[#FFF9FC]/12 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {WALLPAPER_CATALOG.map((preset) => {
              const selected = profile.wallpaper.activeWallpaperId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => void handleSelectWallpaper(preset.id)}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl border text-left transition-all cursor-pointer',
                    selected
                      ? 'border-[#FF686B] ring-2 ring-[#FF686B]/55'
                      : 'border-[#E8D9FF]/18 hover:border-[#E8D9FF]/45'
                  )}
                >
                  <img
                    src={preset.imageUrl}
                    alt={preset.name}
                    className="h-20 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="flex items-center justify-between gap-1 bg-[#160D30]/92 px-2.5 py-1.5 text-[11px] font-semibold text-[#FFF9FC]">
                    <span className="truncate">{preset.name}</span>
                    {selected && <Check className="h-3 w-3 shrink-0 text-[#FF686B]" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/settings?tab=wallpapers')}
            >
              Full Wallpaper Settings
            </Button>
          </div>
        </div>
      )}

      {/* Plant Panel -> Consistency & Room Growth Progress */}
      {activePanel === 'plant' && (
        <div
          role="dialog"
          aria-label="Consistency and Room Growth Progress"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,440px)] rounded-3xl border border-[#E8D9FF]/25 bg-[#1B0F38]/94 p-5 backdrop-blur-xl shadow-2xl space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sprout className="h-4.5 w-4.5 text-[#A8B5A2]" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#CBB9EC]">
                  {currentThemeDef.name}
                </p>
                <h2 className="font-editorial text-lg font-bold text-[#FFF9FC]">
                  Stage {roomProgression.unlockedStage} · {stageMeta.title}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label="Close plant progress panel"
              className="rounded-full p-1 text-[#CBB9EC] hover:bg-[#FFF9FC]/12 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#E8D9FF]/90">{stageMeta.summary}</p>

          <div className="rounded-2xl bg-[#291751]/85 border border-[#E8D9FF]/15 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#CBB9EC] font-medium">Cumulative successful days</span>
              <span className="font-bold tabular-nums text-[#FFF9FC]">
                {roomProgression.successfulDays} day
                {roomProgression.successfulDays === 1 ? '' : 's'}
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[#160D30] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#762BEE] transition-all duration-500"
                style={{ width: `${roomProgression.stageProgressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#CBB9EC]">
              <span>
                {roomProgression.nextStageTargetDays !== null
                  ? `${roomProgression.daysRemainingToNextStage} more 70%+ day${roomProgression.daysRemainingToNextStage === 1 ? '' : 's'} to Stage ${roomProgression.unlockedStage + 1}`
                  : 'All 3 growth stages unlocked'}
              </span>
              <span className="tabular-nums font-semibold">
                {roomProgression.stageProgressPercent}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#CBB9EC]">
            <span>
              Today:{' '}
              <strong className="text-[#FFF9FC] tabular-nums">
                {roomProgression.todayCompletedCount}/{roomProgression.todayScheduledCount} (
                {roomProgression.todayCompletionRate}%)
              </strong>
            </span>
            <span className="text-[11px]">
              {roomProgression.todayCountsAsSuccessful
                ? 'Today counts toward growth'
                : 'Complete 70% today to advance'}
            </span>
          </div>
        </div>
      )}

      {/* Character Dialogue -> Personalized Motivational Messages */}
      {activePanel === 'character' && (
        <div
          role="dialog"
          aria-label="Companion Motivational Message"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,460px)] rounded-3xl border border-[#E8D9FF]/25 bg-[#1B0F38]/94 p-5 backdrop-blur-xl shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD166]">
              <MessageCircleHeart className="h-4 w-4 text-[#FF686B]" />
              {profile.companionName}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessageIndex((i) => i + 1)}
                className="inline-flex items-center gap-1 rounded-full bg-[#2A1952] px-2.5 py-1 text-[11px] font-semibold text-[#E8D9FF] hover:bg-[#38236B] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Another note
              </button>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Close companion message"
                className="rounded-full p-1 text-[#CBB9EC] hover:bg-[#FFF9FC]/12 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#FFF9FC]">{activeMessage}</p>
        </div>
      )}
    </div>
  );
}
