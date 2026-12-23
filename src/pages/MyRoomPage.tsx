import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BedDouble,
  BookOpenText,
  Cat,
  Check,
  Coins,
  Cpu,
  Image as ImageIcon,
  Lamp,
  Moon,
  Package,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { InteractiveStudyRoom } from '../components/room/InteractiveStudyRoom';
import { RoomObjectGraphic } from '../components/room/RoomObjectGraphic';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/Input';
import { useApp } from '../contexts/AppContext';
import { evaluateAchievementProgress } from '../services/achievementsCatalog';
import { buildCompanionDialogue } from '../services/companionDialogue';
import { calculateGoalProgressStats, calculateLevelProgress } from '../services/progressionEngine';
import {
  MIRA_POSE_SPECS,
  ROOM_SCENERY_URLS,
  resolveMiraPoseFromCompanionState,
  type MiraPoseId,
  type RoomHotspotId,
} from '../services/roomAssetManifest';
import {
  COMPANION_OUTFIT_CATALOG,
  ROOM_ITEM_CATALOG,
} from '../services/roomCatalog';
import { getRoomAtmosphereProfile } from '../services/roomLighting';
import { WALLPAPER_CATALOG } from '../services/wallpaperCatalog';
import {
  SKILL_DOMAINS,
  type CompanionInteractionFrequency,
  type CompanionPersonalityMode,
  type CompanionState,
  type PetActivityState,
  type PetCoatId,
  type RoomLightingMode,
  type WallpaperThemeId,
} from '../types';
import { cn } from '../utils/cn';
import { getTodayKey } from '../utils/date';

type ActiveRoomDrawer =
  | null
  | 'customize'
  | 'window'
  | 'bookshelf'
  | 'workbench'
  | 'character'
  | 'inventory'
  | 'shop';

const POSE_TO_COMPANION_STATE: Record<MiraPoseId, CompanionState> = {
  'sitting-desk': 'idle',
  studying: 'studying',
  typing: 'coding',
  reading: 'reading',
  relaxing: 'resting',
  standing: 'waving',
  celebrating: 'celebrating',
};

export function MyRoomPage() {
  const navigate = useNavigate();
  const {
    profile,
    habits,
    completions,
    focusSessions,
    journalEntries,
    goals,
    companionProgression,
    updateProfile,
    updateWallpaper,
    updateCompanionSettings,
    setRoomLighting,
    setCompanionOutfit,
    setCompanionActivity,
    updateVirtualPet,
    triggerCompanionBurst,
    showToast,
  } = useApp();

  const [drawer, setDrawer] = useState<ActiveRoomDrawer>(null);
  const [lampOn, setLampOn] = useState<boolean>(
    () => getRoomAtmosphereProfile(companionProgression.roomLighting, true).recommendedLampOn
  );
  const [restMode, setRestMode] = useState<boolean>(false);
  const [customizeHighlight, setCustomizeHighlight] = useState<boolean>(false);
  const [petActivity, setPetActivity] = useState<PetActivityState>('sleeping');
  const [dialogueVisible, setDialogueVisible] = useState<boolean>(true);
  const [overridePose, setOverridePose] = useState<MiraPoseId | null>(null);

  const [companionNameInput, setCompanionNameInput] = useState(profile.companionName);
  const [petNameInput, setPetNameInput] = useState(companionProgression.pet.name);

  const levelInfo = useMemo(
    () => calculateLevelProgress(companionProgression.totalXp),
    [companionProgression.totalXp]
  );

  // Honest Bloom Coins derived directly from real recorded XP (1 Coin per 10 XP; 0 on fresh accounts)
  const bloomCoins = Math.floor(Math.max(0, companionProgression.totalXp) / 10);

  const achievementSummary = useMemo(
    () =>
      evaluateAchievementProgress(
        { habits, completions, focusSessions, journalEntries, goals },
        levelInfo.level,
        companionProgression.unlockedAchievementKeys,
        companionProgression.unlockedItemIds
      ),
    [
      habits,
      completions,
      focusSessions,
      journalEntries,
      goals,
      levelInfo.level,
      companionProgression.unlockedAchievementKeys,
      companionProgression.unlockedItemIds,
    ]
  );

  const atmosphere = useMemo(
    () => getRoomAtmosphereProfile(companionProgression.roomLighting, lampOn),
    [companionProgression.roomLighting, lampOn]
  );

  const todayKey = getTodayKey();
  const nextHabit = habits.find((h) => !h.archived);
  const nextDeadlineGoal = goals.find((g) => g.status === 'active' && g.deadline);
  const latestMood =
    journalEntries.find((j) => j.date === todayKey)?.mood ?? journalEntries[0]?.mood;

  const dialogue = useMemo(() => {
    if (restMode) {
      return `Slow breath, ${profile.preferredName}. Take a gentle pause—your desk will be right here when you're ready.`;
    }
    return buildCompanionDialogue({
      preferredName: profile.preferredName,
      companionName: profile.companionName,
      personality: profile.companion.personality ?? 'adaptive',
      frequency: profile.companion.interactionFrequency ?? 'balanced',
      hour: new Date().getHours(),
      currentTaskTitle: nextHabit?.title,
      upcomingDeadlineTitle: nextDeadlineGoal?.title,
      completedGoalsCount: goals.filter((g) => g.status === 'completed').length,
      latestMood,
    });
  }, [
    restMode,
    profile.preferredName,
    profile.companionName,
    profile.companion.personality,
    profile.companion.interactionFrequency,
    nextHabit?.title,
    nextDeadlineGoal?.title,
    goals,
    latestMood,
  ]);

  const learningGoals = useMemo(
    () =>
      goals.filter(
        (g) =>
          g.status !== 'archived' &&
          (g.skillDomain === 'Academics' ||
            g.skillDomain === 'Technology' ||
            g.skillDomain === 'Creativity' ||
            g.category === 'Academics' ||
            g.category === 'AI Engineering' ||
            g.category === 'Daily Curiosity Lab')
      ),
    [goals]
  );

  const engineeringGoals = useMemo(
    () =>
      goals.filter(
        (g) =>
          g.status !== 'archived' &&
          (g.skillDomain === 'Engineering' || g.category === 'Coding and DSA')
      ),
    [goals]
  );

  const activePose: MiraPoseId = restMode
    ? 'relaxing'
    : overridePose ?? resolveMiraPoseFromCompanionState(companionProgression.currentActivity);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  const handleHotspotClick = (id: RoomHotspotId) => {
    switch (id) {
      case 'laptop':
        navigate('/focus');
        return;
      case 'diary':
        navigate('/journal');
        return;
      case 'window':
        setDrawer((prev) => (prev === 'window' ? null : 'window'));
        return;
      case 'bookshelf':
        setDrawer((prev) => (prev === 'bookshelf' ? null : 'bookshelf'));
        return;
      case 'workbench':
        setDrawer((prev) => (prev === 'workbench' ? null : 'workbench'));
        return;
      case 'lamp': {
        const nextLamp = !lampOn;
        setLampOn(nextLamp);
        const targetLighting: RoomLightingMode =
          companionProgression.roomLighting === 'night' && !nextLamp
            ? 'day'
            : companionProgression.roomLighting === 'day' && nextLamp
              ? 'night'
              : companionProgression.roomLighting;
        if (targetLighting !== companionProgression.roomLighting) {
          void setRoomLighting(targetLighting);
        }
        showToast({
          title: nextLamp ? 'Warm lamp turned on' : 'Room lighting dimmed',
          description: getRoomAtmosphereProfile(targetLighting, nextLamp).label,
          variant: 'neutral',
        });
        return;
      }
      case 'bed': {
        const nextRest = !restMode;
        setRestMode(nextRest);
        setDialogueVisible(true);
        if (nextRest) {
          setLampOn(true);
          void setCompanionActivity('resting');
        } else {
          void setCompanionActivity('idle');
        }
        return;
      }
    }
  };

  const handlePetClick = () => {
    const nextState: PetActivityState =
      petActivity === 'sleeping'
        ? 'sitting'
        : petActivity === 'sitting'
          ? 'playing'
          : petActivity === 'playing'
            ? 'walking'
            : 'sleeping';
    setPetActivity(nextState);
    showToast({
      title: `${companionProgression.pet.name} is ${nextState === 'sleeping' ? 'curling up for a nap' : nextState === 'playing' ? 'purring playfully!' : nextState === 'walking' ? 'exploring the rug' : 'sitting beside your desk'}`,
      variant: 'sage',
    });
  };

  const handleSelectScenery = async (themeId: Exclude<WallpaperThemeId, 'custom'>) => {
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

  const handleSelectPose = async (pose: MiraPoseId) => {
    setRestMode(pose === 'relaxing');
    setOverridePose(pose);
    triggerCompanionBurst('playful');
    await setCompanionActivity(POSE_TO_COMPANION_STATE[pose]);
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#120926] text-[#FFF9FC]">
      {/* Full-Viewport Grounded 16:9 Layered Bedroom Stage */}
      <InteractiveStudyRoom
        wallpaper={profile.wallpaper}
        companionName={profile.companionName}
        companionVisible={profile.companion.visible}
        companionOutfit={companionProgression.currentOutfitId}
        companionActivity={companionProgression.currentActivity}
        overridePose={overridePose}
        animationsEnabled={profile.animationsEnabled}
        lighting={companionProgression.roomLighting}
        lampOn={lampOn}
        restMode={restMode}
        customizeHighlight={customizeHighlight || drawer === 'customize'}
        pet={companionProgression.pet}
        petActivity={petActivity}
        onHotspotClick={handleHotspotClick}
        onCharacterClick={() => setDrawer((prev) => (prev === 'character' ? null : 'character'))}
        onPetClick={handlePetClick}
      />

      {/* TOP FLOATING HUD CONTROLS */}
      <header className="pointer-events-none fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4">
        {/* Top Left: Back + My Room + Current Level */}
        <div className="pointer-events-auto inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#160D30]/80 border border-[#E8D9FF]/22 px-2 sm:px-2.5 py-1.5 backdrop-blur-md shadow-[0_10px_28px_-8px_rgba(12,6,28,0.65)] shrink-0">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#E8D9FF] hover:bg-[#FFF9FC]/14 hover:text-[#FFF9FC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="text-xs sm:text-sm font-bold tracking-tight text-[#FFF9FC] whitespace-nowrap pr-0.5">
            My Room
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#762BEE]/90 px-2 sm:px-2.5 py-0.5 text-[11px] font-bold text-[#FFF9FC] whitespace-nowrap tabular-nums">
            <Sparkles className="h-3 w-3 shrink-0 text-[#FFD166]" />
            Lv. {levelInfo.level}
          </span>
        </div>

        {/* Top Right: Bloom Coins Balance + Customize */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDrawer((prev) => (prev === 'shop' ? null : 'shop'))}
            title="Bloom Coins — earned from real habits, focus sessions, journal pages & milestones"
            aria-label={`Bloom Coins balance: ${bloomCoins}`}
            className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-full bg-[#160D30]/80 border border-[#E8D9FF]/22 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#FFF9FC] whitespace-nowrap backdrop-blur-md shadow-[0_10px_28px_-8px_rgba(12,6,28,0.65)] hover:bg-[#211441]/90 transition-colors cursor-pointer tabular-nums"
          >
            <Coins className="h-3.5 w-3.5 shrink-0 text-[#FFD166]" />
            <span>{bloomCoins}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const opening = drawer !== 'customize';
              setDrawer(opening ? 'customize' : null);
              if (opening) setCustomizeHighlight(false);
            }}
            aria-expanded={drawer === 'customize'}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap backdrop-blur-md shadow-[0_10px_28px_-8px_rgba(12,6,28,0.65)] transition-colors cursor-pointer',
              drawer === 'customize'
                ? 'bg-[#762BEE] border-[#E8D9FF]/45 text-[#FFF9FC]'
                : 'bg-[#160D30]/80 border-[#E8D9FF]/22 text-[#FFF9FC] hover:bg-[#211441]/90'
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span>Customize</span>
          </button>
        </div>
      </header>

      {/* Rest Mode Banner OR Subtle Dismissible Companion Whisper */}
      {restMode ? (
        <div className="pointer-events-auto fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,420px)] rounded-2xl bg-[#160D30]/86 border border-[#E8D9FF]/25 px-4 py-3 text-center backdrop-blur-md shadow-xl space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD9A0]">
            <BedDouble className="h-3.5 w-3.5" />
            <span>Rest Mode · Quiet recharge</span>
          </div>
          <p className="text-xs leading-relaxed text-[#FFF9FC]/92">{dialogue}</p>
          <div className="flex items-center justify-center gap-2 pt-0.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setRestMode(false);
                void setCompanionActivity('idle');
              }}
            >
              Return to desk
            </Button>
            <Button variant="coral" size="sm" onClick={() => navigate('/break-room')}>
              Break Lounge
            </Button>
          </div>
        </div>
      ) : (
        dialogueVisible &&
        drawer === null && (
          <div className="pointer-events-auto fixed top-16 left-3 sm:top-auto sm:bottom-20 sm:left-5 z-35 max-w-[min(86vw,340px)] rounded-2xl bg-[#160D30]/78 border border-[#E8D9FF]/20 px-3.5 py-2.5 text-[#FFF9FC] backdrop-blur-md shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFB2B5]">
                <Sparkles className="h-3 w-3" />
                {profile.companionName}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#E8D9FF]/75">{atmosphere.label}</span>
                <button
                  type="button"
                  onClick={() => setDialogueVisible(false)}
                  aria-label="Hide companion message"
                  className="text-[#E8D9FF]/60 hover:text-[#FFF9FC] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-0.5 text-xs leading-snug text-[#FFF9FC]/95">{dialogue}</p>
          </div>
        )
      )}

      {/* BOTTOM CENTER FLOATING DOCK: Focus | Journal | Inventory | Shop */}
      <nav
        aria-label="Room quick actions"
        className="pointer-events-none fixed bottom-3 sm:bottom-5 inset-x-0 z-40 flex justify-center px-3"
      >
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-[#160D30]/82 border border-[#E8D9FF]/22 p-1.5 backdrop-blur-md shadow-[0_14px_34px_-10px_rgba(12,6,28,0.78)]">
          <Link
            to="/focus"
            className="inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#FFF9FC] hover:bg-[#FFF9FC]/12 transition-colors"
          >
            <Target className="h-3.5 w-3.5 text-[#FF8789]" />
            <span>Focus</span>
          </Link>

          <Link
            to="/journal"
            className="inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#FFF9FC] hover:bg-[#FFF9FC]/12 transition-colors"
          >
            <BookOpenText className="h-3.5 w-3.5 text-[#E8D9FF]" />
            <span>Journal</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawer((prev) => (prev === 'inventory' ? null : 'inventory'))}
            aria-expanded={drawer === 'inventory'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
              drawer === 'inventory'
                ? 'bg-[#762BEE] text-[#FFF9FC]'
                : 'text-[#FFF9FC] hover:bg-[#FFF9FC]/12'
            )}
          >
            <Package className="h-3.5 w-3.5 text-[#B99BFF]" />
            <span>Inventory</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawer((prev) => (prev === 'shop' ? null : 'shop'))}
            aria-expanded={drawer === 'shop'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
              drawer === 'shop'
                ? 'bg-[#762BEE] text-[#FFF9FC]'
                : 'text-[#FFF9FC] hover:bg-[#FFF9FC]/12'
            )}
          >
            <Store className="h-3.5 w-3.5 text-[#FFD166]" />
            <span>Shop</span>
          </button>
        </div>
      </nav>

      {/* ========================================================================
          CONTEXTUAL FLOATING ROOM DRAWERS
         ======================================================================== */}
      {drawer !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#120926]/55 backdrop-blur-xs"
          onClick={() => setDrawer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[82dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#E8D9FF]/22 bg-[#1D1138]/96 text-[#FFF9FC] p-5 sm:p-6 shadow-[0_24px_60px_-14px_rgba(7,3,20,0.85)] space-y-5"
          >
            {/* WINDOW SCENERY PICKER */}
            {drawer === 'window' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4.5 w-4.5 text-[#FFB37B]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      Window Scenery
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close scenery picker"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {WALLPAPER_CATALOG.map((scene) => {
                    const selected = profile.wallpaper.activeWallpaperId === scene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => void handleSelectScenery(scene.id)}
                        className={cn(
                          'relative overflow-hidden rounded-2xl border text-left transition-all cursor-pointer',
                          selected
                            ? 'border-[#FF686B] ring-2 ring-[#FF686B]/55'
                            : 'border-[#E8D9FF]/20 hover:border-[#E8D9FF]/50'
                        )}
                      >
                        <div className="relative h-28 w-full">
                          <img
                            src={ROOM_SCENERY_URLS[scene.id]}
                            alt={scene.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#160D30]/88 via-[#160D30]/20 to-transparent" />
                          {selected && (
                            <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF686B] text-[#FFF9FC]">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <div className="absolute bottom-2.5 left-3 right-3">
                            <p className="text-sm font-bold text-[#FFF9FC]">{scene.name}</p>
                            <p className="text-[11px] text-[#E8D9FF]/85 line-clamp-1">
                              {scene.subtitle}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* BOOKSHELF: LEARNING GOALS */}
            {drawer === 'bookshelf' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpenText className="h-4.5 w-4.5 text-[#E8D9FF]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      Learning Goals
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close learning goals"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {learningGoals.length === 0 ? (
                  <p className="text-xs sm:text-sm text-[#CBB9EC]">
                    No learning goals yet. Create an Academics, AI, or Curiosity goal in Journey.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {learningGoals.map((goal) => {
                      const stats = calculateGoalProgressStats(goal);
                      return (
                        <div
                          key={goal.id}
                          className="rounded-2xl border border-[#E8D9FF]/16 bg-[#27174A]/85 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-[#FFF9FC]">{goal.title}</p>
                            <span className="text-xs font-bold text-[#FFD166] tabular-nums">
                              {stats.percent}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#FFF9FC]/15 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#762BEE]"
                              style={{ width: `${stats.percent}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-[#CBB9EC]">
                            {goal.currentValue} / {goal.targetValue} {goal.unit} · {goal.category}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    variant="coral"
                    size="sm"
                    onClick={() => {
                      setDrawer(null);
                      navigate('/journey?domain=Academics');
                    }}
                  >
                    Open Learning in Journey
                  </Button>
                </div>
              </>
            )}

            {/* WORKBENCH: ENGINEERING GOALS */}
            {drawer === 'workbench' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4.5 w-4.5 text-[#6CF6C2]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      Engineering Workbench
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close engineering goals"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {engineeringGoals.length === 0 ? (
                  <p className="text-xs sm:text-sm text-[#CBB9EC]">
                    No active engineering projects yet. Add a Coding &amp; DSA or Electronics target in Journey.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {engineeringGoals.map((goal) => {
                      const stats = calculateGoalProgressStats(goal);
                      return (
                        <div
                          key={goal.id}
                          className="rounded-2xl border border-[#E8D9FF]/16 bg-[#27174A]/85 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-[#FFF9FC]">{goal.title}</p>
                            <span className="text-xs font-bold text-[#6CF6C2] tabular-nums">
                              {stats.percent}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#FFF9FC]/15 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#FF686B]"
                              style={{ width: `${stats.percent}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-[#CBB9EC]">
                            {goal.currentValue} / {goal.targetValue} {goal.unit}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    variant="coral"
                    size="sm"
                    onClick={() => {
                      setDrawer(null);
                      navigate('/journey?domain=Engineering');
                    }}
                  >
                    Open Engineering in Journey
                  </Button>
                </div>
              </>
            )}

            {/* CHARACTER: POSES, PERSONALITY & WARDROBE PREVIEW */}
            {drawer === 'character' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4.5 w-4.5 text-[#FF686B]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      {profile.companionName} · Studio Companion
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close companion panel"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Supported Transparent Character Poses */}
                <div className="space-y-2">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#CBB9EC]">
                    Room Pose
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(MIRA_POSE_SPECS) as MiraPoseId[]).map((poseKey) => {
                      const spec = MIRA_POSE_SPECS[poseKey];
                      const active = activePose === poseKey;
                      return (
                        <button
                          key={poseKey}
                          type="button"
                          onClick={() => void handleSelectPose(poseKey)}
                          className={cn(
                            'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                            active
                              ? 'bg-[#762BEE] text-[#FFF9FC]'
                              : 'bg-[#2B1B54] text-[#E8D9FF] hover:bg-[#38246A]'
                          )}
                        >
                          {spec.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Wardrobe Preview (Full Wardrobe deferred per spec) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#CBB9EC]">
                      Wardrobe Unlocks
                    </span>
                    <span className="text-[11px] text-[#E8D9FF]/75">Full wardrobe coming soon</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COMPANION_OUTFIT_CATALOG.map((outfit) => {
                      const unlocked = levelInfo.level >= outfit.unlockLevel;
                      const equipped = companionProgression.currentOutfitId === outfit.id;
                      return (
                        <button
                          key={outfit.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => void setCompanionOutfit(outfit.id)}
                          className={cn(
                            'flex items-center justify-between gap-2.5 rounded-2xl border p-3 text-left',
                            unlocked ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed',
                            equipped
                              ? 'border-[#FF686B] bg-[#762BEE]/30'
                              : 'border-[#E8D9FF]/18 bg-[#27174A]/80'
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              style={{ backgroundColor: outfit.primaryHex }}
                              className="h-6 w-6 shrink-0 rounded-lg border border-[#FFF9FC]/60"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#FFF9FC] truncate">
                                {outfit.name}
                              </p>
                              <p className="text-[10px] text-[#CBB9EC]">
                                {unlocked ? 'Unlocked' : outfit.unlockHint}
                              </p>
                            </div>
                          </div>
                          {equipped && (
                            <span className="rounded-full bg-[#FF686B] px-2 py-0.5 text-[10px] font-bold">
                              Active
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Companion Name & Personality */}
                <div className="space-y-3 border-t border-[#E8D9FF]/15 pt-3">
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <InputField
                        label="Companion name"
                        value={companionNameInput}
                        onChange={(e) => setCompanionNameInput(e.target.value)}
                        maxLength={40}
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => {
                        void updateProfile({
                          companionName: companionNameInput.trim() || 'Mira',
                        });
                        showToast({ title: 'Companion renamed', variant: 'sage' });
                      }}
                    >
                      Save
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'adaptive', label: 'Adaptive' },
                        { id: 'calm-companion', label: 'Calm' },
                        { id: 'best-friend', label: 'Best friend' },
                        { id: 'strict-mentor', label: 'Mentor' },
                      ] as { id: CompanionPersonalityMode; label: string }[]
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => void updateCompanionSettings({ personality: p.id })}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer',
                          (profile.companion.personality ?? 'adaptive') === p.id
                            ? 'border-[#FF686B] bg-[#762BEE]/35 text-[#FFF9FC]'
                            : 'border-[#E8D9FF]/18 bg-[#27174A]/70 text-[#E8D9FF]'
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {(['quiet', 'balanced', 'lively'] as CompanionInteractionFrequency[]).map(
                      (freq) => (
                        <button
                          key={freq}
                          type="button"
                          onClick={() =>
                            void updateCompanionSettings({ interactionFrequency: freq })
                          }
                          className={cn(
                            'flex-1 rounded-xl border py-1.5 text-xs font-semibold capitalize cursor-pointer',
                            (profile.companion.interactionFrequency ?? 'balanced') === freq
                              ? 'border-[#762BEE] bg-[#762BEE] text-[#FFF9FC]'
                              : 'border-[#E8D9FF]/18 text-[#CBB9EC]'
                          )}
                        >
                          {freq}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </>
            )}

            {/* CUSTOMIZE ROOM PANEL */}
            {drawer === 'customize' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4.5 w-4.5 text-[#E8D9FF]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      Customize Studio
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close customize panel"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Lighting & Moon Lamp */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#CBB9EC]">
                    Room Atmosphere · {atmosphere.label}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['auto', 'day', 'night'] as RoomLightingMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => void setRoomLighting(mode)}
                        className={cn(
                          'inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold capitalize cursor-pointer',
                          companionProgression.roomLighting === mode
                            ? 'border-[#FF686B] bg-[#762BEE] text-[#FFF9FC]'
                            : 'border-[#E8D9FF]/18 bg-[#27174A]/80 text-[#E8D9FF]'
                        )}
                      >
                        {mode === 'day' ? (
                          <Sun className="h-3.5 w-3.5" />
                        ) : mode === 'night' ? (
                          <Moon className="h-3.5 w-3.5" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>{mode === 'auto' ? 'Auto time' : mode}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setLampOn((v) => !v)}
                      className="flex items-center justify-between rounded-xl border border-[#E8D9FF]/18 bg-[#27174A]/80 px-3.5 py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Lamp className="h-4 w-4 text-[#FFD166]" />
                        Moon lamp &amp; lights
                      </span>
                      <span className="text-[#FFD166]">{lampOn ? 'On' : 'Off'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCustomizeHighlight((v) => !v)}
                      className="flex items-center justify-between rounded-xl border border-[#E8D9FF]/18 bg-[#27174A]/80 px-3.5 py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      <span>Highlight interactive objects</span>
                      <span className="text-[#E8D9FF]">{customizeHighlight ? 'On' : 'Off'}</span>
                    </button>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() => setDrawer('window')}
                  leftIcon={<ImageIcon className="h-3.5 w-3.5" />}
                >
                  Change Window Scenery
                </Button>

                {/* Pet Preferences */}
                <div className="space-y-3 border-t border-[#E8D9FF]/15 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CBB9EC]">
                      <Cat className="h-4 w-4 text-[#FFB2B5]" />
                      Virtual Cat ({companionProgression.pet.name})
                    </span>
                    <input
                      type="checkbox"
                      checked={companionProgression.pet.enabled}
                      onChange={(e) => void updateVirtualPet({ enabled: e.target.checked })}
                      aria-label="Show study cat"
                      className="h-4 w-4 accent-[#762BEE] cursor-pointer"
                    />
                  </div>

                  {companionProgression.pet.enabled && (
                    <>
                      <div className="flex gap-2 items-end">
                        <div className="flex-1">
                          <InputField
                            label="Cat name"
                            value={petNameInput}
                            onChange={(e) => setPetNameInput(e.target.value)}
                            maxLength={24}
                          />
                        </div>
                        <Button
                          variant="secondary"
                          size="md"
                          onClick={() =>
                            void updateVirtualPet({ name: petNameInput.trim() || 'Mochi' })
                          }
                        >
                          Save
                        </Button>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        {(['lavender', 'calico', 'tuxedo', 'cream'] as PetCoatId[]).map(
                          (coat) => (
                            <button
                              key={coat}
                              type="button"
                              onClick={() => void updateVirtualPet({ coat })}
                              className={cn(
                                'rounded-xl border py-1.5 text-xs font-semibold capitalize cursor-pointer',
                                companionProgression.pet.coat === coat
                                  ? 'border-[#FF686B] bg-[#762BEE] text-[#FFF9FC]'
                                  : 'border-[#E8D9FF]/18 text-[#CBB9EC]'
                              )}
                            >
                              {coat}
                            </button>
                          )
                        )}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}

            {/* INVENTORY & ACHIEVEMENT REWARDS */}
            {drawer === 'inventory' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="h-4.5 w-4.5 text-[#B99BFF]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      Room Inventory &amp; Skills
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close inventory"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ROOM_ITEM_CATALOG.map((item) => {
                    const unlocked = achievementSummary.nextUnlockedItems.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border p-3',
                          unlocked
                            ? 'border-[#E8D9FF]/22 bg-[#27174A]/90'
                            : 'border-dashed border-[#E8D9FF]/14 bg-[#160D30]/55 opacity-65'
                        )}
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#160D30]">
                          <RoomObjectGraphic itemId={item.id} lampOn={lampOn} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#FFF9FC] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#CBB9EC] leading-snug">
                            {unlocked ? item.description : `Unlock: ${item.unlockHint}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 border-t border-[#E8D9FF]/15 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#CBB9EC]">
                      <Award className="h-3.5 w-3.5 text-[#FFD166]" />
                      Activity Skill Progress
                    </span>
                    <span className="text-[11px] text-[#E8D9FF]/75">
                      Level {levelInfo.level} · {levelInfo.totalXp} XP
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {SKILL_DOMAINS.map((domain) => {
                      const xp = companionProgression.skillXp[domain] ?? 0;
                      const lv = Math.floor(xp / 100) + 1;
                      return (
                        <div
                          key={domain}
                          className="rounded-xl bg-[#27174A]/75 px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold text-[#FFF9FC] truncate">{domain}</span>
                          <span className="text-[11px] text-[#FFD9A0] tabular-nums">
                            Lv.{lv} · {xp} XP
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* SHOP PREVIEW (Intentionally deferred full catalog per architecture phase) */}
            {drawer === 'shop' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Store className="h-4.5 w-4.5 text-[#FFD166]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      Bloom Shop Preview
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close shop preview"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-2xl border border-[#FFD166]/30 bg-[#27174A]/90 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#CBB9EC]">Available Bloom Coins</p>
                    <p className="font-editorial text-2xl font-extrabold text-[#FFF9FC] tabular-nums">
                      {bloomCoins} Coins
                    </p>
                    <p className="text-[11px] text-[#E8D9FF]/80 mt-0.5">
                      Earned directly from completed habits, focus sessions, journal reflections &amp; goals (1 Coin per 10 XP).
                    </p>
                  </div>
                  <Coins className="h-9 w-9 shrink-0 text-[#FFD166]" />
                </div>

                <div className="rounded-2xl border border-dashed border-[#E8D9FF]/25 bg-[#160D30]/60 p-4 space-y-2">
                  <p className="text-sm font-bold text-[#FFF9FC]">
                    Full Room Shop &amp; Wardrobe Coming Soon
                  </p>
                  <p className="text-xs leading-relaxed text-[#CBB9EC]">
                    Custom outfits, seasonal decor bundles, and cozy furniture sets will open here soon. Meanwhile, earn Bloom Coins through your daily study sessions and unlock milestone room rewards in Inventory.
                  </p>
                  <div className="pt-1 flex flex-wrap gap-2">
                    <Button variant="coral" size="sm" onClick={() => setDrawer('character')}>
                      View Outfits
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setDrawer('inventory')}>
                      View Inventory
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
