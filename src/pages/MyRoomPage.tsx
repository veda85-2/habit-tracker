import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BedDouble,
  BookOpenText,
  Cat,
  Check,
  Coins,
  Cpu,
  Image as ImageIcon,
  Lamp,
  Layers,
  Moon,
  Package,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  Target,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BloomShopModal } from '../components/room/BloomShopModal';
import { InteractiveStudyRoom } from '../components/room/InteractiveStudyRoom';
import { PetCustomizerPanel } from '../components/room/PetCustomizerPanel';
import { WardrobeModal } from '../components/room/WardrobeModal';
import { Button } from '../components/ui/Button';
import { useApp } from '../contexts/AppContext';
import { buildCompanionDialogue } from '../services/companionDialogue';
import {
  calculateGoalProgressStats,
  calculateLevelProgress,
} from '../services/progressionEngine';
import {
  MIRA_POSE_SPECS,
  ROOM_SCENERY_URLS,
  resolveMiraPoseFromCompanionState,
  type MiraPoseId,
  type RoomHotspotId,
} from '../services/roomAssetManifest';
import { getRoomAtmosphereProfile } from '../services/roomLighting';
import {
  clampRoomItemPlacement,
  resolveNaturalPetBehavior,
} from '../services/shopCatalog';
import { WALLPAPER_CATALOG } from '../services/wallpaperCatalog';
import type {
  PetActivityState,
  PlacedRoomItem,
  RoomLightingMode,
  ShopCatalogItem,
  ShopCategoryId,
  WallpaperThemeId,
} from '../types';
import { cn } from '../utils/cn';
import { getTodayKey } from '../utils/date';

type ActiveRoomDrawer =
  | null
  | 'window'
  | 'bookshelf'
  | 'workbench'
  | 'pet'
  | 'wardrobe'
  | 'shop'
  | 'inventory';

export function MyRoomPage() {
  const navigate = useNavigate();
  const {
    profile,
    habits,
    goals,
    journalEntries,
    activeBreak,
    companionProgression,
    wallet,
    coinTransactions,
    inventory,
    shopCatalog,
    updateWallpaper,
    setRoomLighting,
    setCompanionActivity,
    saveCharacterAppearance,
    saveRoomConfiguration,
    updateVirtualPet,
    purchaseShopItem,
    toggleInventoryEquip,
    showToast,
  } = useApp();

  const [drawer, setDrawer] = useState<ActiveRoomDrawer>(null);
  const [shopInitialCategory, setShopInitialCategory] = useState<ShopCategoryId | 'all'>('all');
  const [lampOn, setLampOn] = useState<boolean>(
    () => getRoomAtmosphereProfile(companionProgression.roomLighting, true).recommendedLampOn
  );
  const [restMode, setRestMode] = useState<boolean>(false);
  const [petManualOverride, setPetManualOverride] = useState<PetActivityState | null>(null);
  const [dialogueVisible, setDialogueVisible] = useState<boolean>(true);
  const [overridePose, setOverridePose] = useState<MiraPoseId | null>(null);

  // Room Decoration Mode with full Undo / Redo history & live draft
  const [decorationMode, setDecorationMode] = useState<boolean>(false);
  const [decorDraftItems, setDecorDraftItems] = useState<PlacedRoomItem[]>(
    () => companionProgression.roomConfig?.items ?? []
  );
  const [decorDraftThemeId, setDecorDraftThemeId] = useState<string>(
    () => companionProgression.roomConfig?.activeThemeId ?? 'default'
  );
  const [selectedDecorId, setSelectedDecorId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<PlacedRoomItem[][]>([]);
  const [redoStack, setRedoStack] = useState<PlacedRoomItem[][]>([]);

  // Sync saved room items when entering idle state from hydrated server data
  useEffect(() => {
    if (!decorationMode) {
      setDecorDraftItems(companionProgression.roomConfig?.items ?? []);
      setDecorDraftThemeId(companionProgression.roomConfig?.activeThemeId ?? 'default');
    }
  }, [decorationMode, companionProgression.roomConfig]);

  const levelInfo = useMemo(
    () => calculateLevelProgress(companionProgression.totalXp),
    [companionProgression.totalXp]
  );

  // Real independent Bloom Coin balance from wallets ledger
  const bloomCoins = wallet.coinBalance;

  const atmosphere = useMemo(
    () => getRoomAtmosphereProfile(companionProgression.roomLighting, lampOn),
    [companionProgression.roomLighting, lampOn]
  );

  const naturalPetActivity = useMemo(
    () =>
      resolveNaturalPetBehavior({
        isFocusing: false,
        isOnBreak: Boolean(activeBreak?.active),
        hourOfDay: new Date().getHours(),
        manualOverride: petManualOverride,
      }),
    [activeBreak?.active, petManualOverride]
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
      personality:
        companionProgression.appearance?.personality ??
        profile.companion.personality ??
        'adaptive',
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
    companionProgression.appearance?.personality,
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

  const ownedPlaceableCatalog = useMemo(() => {
    const ownedIds = new Set(inventory.map((i) => i.itemId));
    return shopCatalog.filter(
      (item) => ownedIds.has(item.id) && Boolean(item.roomPlacement)
    );
  }, [inventory, shopCatalog]);

  const ownedThemesCatalog = useMemo(() => {
    const ownedIds = new Set(inventory.map((i) => i.itemId));
    return shopCatalog.filter(
      (item) => item.category === 'room-themes' && ownedIds.has(item.id)
    );
  }, [inventory, shopCatalog]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  const pushDecorSnapshot = (nextItems: PlacedRoomItem[]) => {
    setUndoStack((prev) => [...prev.slice(-24), decorDraftItems]);
    setRedoStack([]);
    setDecorDraftItems(nextItems);
  };

  const enterDecorationMode = (focusItemId?: string) => {
    setDrawer(null);
    setUndoStack([]);
    setRedoStack([]);
    const saved = companionProgression.roomConfig?.items ?? [];
    let working = saved;
    if (focusItemId && !working.some((i) => i.itemId === focusItemId)) {
      const def = shopCatalog.find((c) => c.id === focusItemId);
      if (def?.roomPlacement) {
        working = [
          ...working,
          clampRoomItemPlacement(
            focusItemId,
            def.roomPlacement.xPct,
            def.roomPlacement.yPct,
            def.roomPlacement.zIndex
          ),
        ];
        setUndoStack([saved]);
      }
    }
    setDecorDraftItems(working);
    setDecorDraftThemeId(companionProgression.roomConfig?.activeThemeId ?? 'default');
    setSelectedDecorId(focusItemId ?? working[0]?.itemId ?? null);
    setDecorationMode(true);
  };

  const handleTogglePlaceItem = (item: ShopCatalogItem) => {
    if (!item.roomPlacement) return;
    const exists = decorDraftItems.some((p) => p.itemId === item.id);
    if (exists) {
      pushDecorSnapshot(decorDraftItems.filter((p) => p.itemId !== item.id));
      if (selectedDecorId === item.id) setSelectedDecorId(null);
    } else {
      const placed = clampRoomItemPlacement(
        item.id,
        item.roomPlacement.xPct,
        item.roomPlacement.yPct,
        item.roomPlacement.zIndex
      );
      pushDecorSnapshot([...decorDraftItems, placed]);
      setSelectedDecorId(item.id);
    }
  };

  const handleDragItem = (itemId: string, rawX: number, rawY: number) => {
    setDecorDraftItems((prev) =>
      prev.map((entry) => {
        if (entry.itemId !== itemId) return entry;
        return clampRoomItemPlacement(itemId, rawX, rawY, entry.zIndex);
      })
    );
  };

  const preDragSnapshotRef = useRef<PlacedRoomItem[] | null>(null);

  const handleSelectOrStartDrag = (id: string | null) => {
    if (id && !preDragSnapshotRef.current) {
      preDragSnapshotRef.current = decorDraftItems;
    }
    setSelectedDecorId(id);
  };

  const handleDragEnd = (itemId: string) => {
    if (preDragSnapshotRef.current) {
      const before = JSON.stringify(preDragSnapshotRef.current);
      const after = JSON.stringify(decorDraftItems);
      if (before !== after) {
        setUndoStack((u) => [...u.slice(-24), preDragSnapshotRef.current!]);
        setRedoStack([]);
      }
      preDragSnapshotRef.current = null;
    }
    setSelectedDecorId(itemId);
  };

  const handleLayerShift = (itemId: string, delta: number) => {
    const next = decorDraftItems.map((entry) => {
      if (entry.itemId !== itemId) return entry;
      const nextZ = Math.max(21, Math.min(48, (entry.zIndex ?? 34) + delta));
      return { ...entry, zIndex: nextZ };
    });
    pushDecorSnapshot(next);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1]!;
    setRedoStack((r) => [...r, decorDraftItems]);
    setUndoStack((u) => u.slice(0, -1));
    setDecorDraftItems(prevSnapshot);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1]!;
    setUndoStack((u) => [...u, decorDraftItems]);
    setRedoStack((r) => r.slice(0, -1));
    setDecorDraftItems(nextSnapshot);
  };

  const handleRestoreDefaults = () => {
    pushDecorSnapshot([]);
    setDecorDraftThemeId('default');
    setSelectedDecorId(null);
    showToast({ title: 'Restored default studio arrangement (tap Save to apply)', variant: 'neutral' });
  };

  const handleSaveDecoration = async () => {
    await saveRoomConfiguration({
      items: decorDraftItems,
      activeThemeId: decorDraftThemeId,
      updatedAt: new Date().toISOString(),
    });
    setDecorationMode(false);
    setSelectedDecorId(null);
  };

  const handleCancelDecoration = () => {
    setDecorationMode(false);
    setSelectedDecorId(null);
    setDecorDraftItems(companionProgression.roomConfig?.items ?? []);
    setDecorDraftThemeId(companionProgression.roomConfig?.activeThemeId ?? 'default');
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
    const cycle: PetActivityState[] = ['sitting', 'playing', 'walking', 'stretching', 'sleeping'];
    const idx = cycle.indexOf(naturalPetActivity);
    const nextState = cycle[(idx + 1) % cycle.length]!;
    setPetManualOverride(nextState);
    setDrawer((prev) => (prev === 'pet' ? null : 'pet'));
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

  const handleShopEquipToggle = async (item: ShopCatalogItem, equipped: boolean) => {
    await toggleInventoryEquip(item.id, equipped);
    const currentApp = companionProgression.appearance;
    if (item.category === 'outfits') {
      await saveCharacterAppearance({
        ...currentApp,
        outfitId: equipped
          ? (item.id as typeof currentApp.outfitId)
          : 'purple-oversized-hoodie',
      });
    } else if (item.category === 'hairstyles') {
      await saveCharacterAppearance({
        ...currentApp,
        hairstyleId: equipped
          ? (item.id as typeof currentApp.hairstyleId)
          : 'short-bob',
      });
    } else if (item.category === 'accessories') {
      const nextAcc = equipped
        ? Array.from(new Set([...currentApp.accessoryIds, item.id as typeof currentApp.accessoryIds[number]]))
        : currentApp.accessoryIds.filter((a) => a !== item.id);
      await saveCharacterAppearance({
        ...currentApp,
        accessoryIds: nextAcc,
      });
    } else if (item.category === 'pet-accessories') {
      await updateVirtualPet({
        accessory: equipped ? (item.id as typeof companionProgression.pet.accessory) : 'none',
      });
    } else if (item.category === 'room-themes') {
      await saveRoomConfiguration({
        items: decorDraftItems,
        activeThemeId: equipped ? item.id : 'default',
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const activePose: MiraPoseId = restMode
    ? 'relaxing'
    : overridePose ?? resolveMiraPoseFromCompanionState(companionProgression.currentActivity);

  return (
    <div
      data-dark="true"
      className="relative h-dvh w-full overflow-hidden bg-[#120926] text-[#FFF9FC]"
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
      {/* Full-Viewport Grounded 16:9 Layered Bedroom Stage */}
      <InteractiveStudyRoom
        wallpaper={profile.wallpaper}
        companionName={profile.companionName}
        companionVisible={profile.companion.visible}
        companionOutfit={companionProgression.currentOutfitId}
        companionAppearance={companionProgression.appearance}
        companionActivity={companionProgression.currentActivity}
        overridePose={overridePose}
        animationsEnabled={profile.animationsEnabled}
        lighting={companionProgression.roomLighting}
        lampOn={lampOn}
        restMode={restMode}
        customizeHighlight={decorationMode}
        decorationMode={decorationMode}
        placedItems={decorDraftItems}
        activeRoomThemeId={decorDraftThemeId}
        selectedDecorId={selectedDecorId}
        shopCatalog={shopCatalog}
        pet={companionProgression.pet}
        petActivity={naturalPetActivity}
        onHotspotClick={handleHotspotClick}
        onCharacterClick={() => setDrawer('wardrobe')}
        onPetClick={handlePetClick}
        onSelectDecorItem={handleSelectOrStartDrag}
        onDragDecorItem={handleDragItem}
        onDragEndDecorItem={handleDragEnd}
      />

      {/* TOP FLOATING HUD CONTROLS */}
      <header className="pointer-events-none fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4">
        {/* Top Left: Back + My Room + Current Level */}
        <div className="pointer-events-auto inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#160D30]/82 border border-[#E8D9FF]/22 px-2 sm:px-2.5 py-1.5 backdrop-blur-md shadow-[0_10px_28px_-8px_rgba(12,6,28,0.65)] shrink-0">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#E8D9FF] hover:bg-[#FFF9FC]/14 hover:text-[#FFF9FC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="text-xs sm:text-sm font-bold tracking-tight text-[#FFF9FC] whitespace-nowrap pr-0.5">
            {decorationMode ? (
              <>
                <span className="sm:hidden">Decorate</span>
                <span className="hidden sm:inline">Decorating Room</span>
              </>
            ) : (
              'My Room'
            )}
          </span>
          <span
            className={cn(
              'shrink-0 items-center gap-1 rounded-full bg-[#762BEE]/90 px-2 sm:px-2.5 py-0.5 text-[11px] font-bold text-[#FFF9FC] whitespace-nowrap tabular-nums',
              decorationMode ? 'hidden sm:inline-flex' : 'inline-flex'
            )}
          >
            <Sparkles className="h-3 w-3 shrink-0 text-[#FFD166]" />
            Lv. {levelInfo.level}
          </span>
        </div>

        {/* Top Right: Bloom Coins + Customize */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShopInitialCategory('all');
              setDrawer('shop');
            }}
            title="Bloom Coins — earned from real habits, focus sessions, journal pages & goals"
            aria-label={`Bloom Coins balance: ${bloomCoins}`}
            className={cn(
              'shrink-0 items-center gap-1 sm:gap-1.5 rounded-full bg-[#160D30]/82 border border-[#E8D9FF]/22 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#FFF9FC] whitespace-nowrap backdrop-blur-md shadow-[0_10px_28px_-8px_rgba(12,6,28,0.65)] hover:bg-[#211441]/90 transition-colors cursor-pointer tabular-nums',
              decorationMode ? 'hidden sm:inline-flex' : 'inline-flex'
            )}
          >
            <Coins className="h-3.5 w-3.5 shrink-0 text-[#FFD166]" />
            <span>{bloomCoins}</span>
          </button>

          {!decorationMode ? (
            <button
              type="button"
              onClick={() => enterDecorationMode()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#160D30]/82 border border-[#E8D9FF]/22 px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#FFF9FC] whitespace-nowrap backdrop-blur-md shadow-[0_10px_28px_-8px_rgba(12,6,28,0.65)] hover:bg-[#762BEE] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span>Customize</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCancelDecoration}
                className="inline-flex items-center gap-1 rounded-full bg-[#160D30]/88 border border-[#E8D9FF]/25 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#E8D9FF] hover:bg-[#2A1952] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSaveDecoration()}
                className="inline-flex items-center gap-1 rounded-full bg-[#762BEE] border border-[#E8D9FF]/40 px-3 sm:px-3.5 py-1.5 text-xs font-bold text-[#FFF9FC] shadow-lg hover:bg-[#8A44FF] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span className="sm:hidden">Save</span>
                <span className="hidden sm:inline">Save Room</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* DECORATION MODE TOOLBAR (Floating Non-Obtrusive Controls) */}
      {decorationMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 sm:bottom-5 z-40 flex flex-col items-center gap-2 px-3">
          {/* Selected Item Depth & Remove Controls + Lighting + Undo/Redo */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-[#160D30]/90 border border-[#E8D9FF]/22 px-3 py-2 backdrop-blur-md shadow-xl">
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              aria-label="Undo layout change"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#FFF9FC] enabled:hover:bg-[#FFF9FC]/12 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              aria-label="Redo layout change"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#FFF9FC] enabled:hover:bg-[#FFF9FC]/12 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Redo2 className="h-3.5 w-3.5" /> Redo
            </button>

            <span className="h-4 w-px bg-[#E8D9FF]/18 mx-0.5" />

            {(['auto', 'day', 'night'] as RoomLightingMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => void setRoomLighting(mode)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer',
                  companionProgression.roomLighting === mode
                    ? 'bg-[#762BEE] text-[#FFF9FC]'
                    : 'text-[#E8D9FF]/80 hover:bg-[#FFF9FC]/10'
                )}
              >
                {mode === 'day' ? (
                  <Sun className="h-3 w-3" />
                ) : mode === 'night' ? (
                  <Moon className="h-3 w-3" />
                ) : (
                  <Lamp className="h-3 w-3" />
                )}
                {mode === 'auto' ? 'Auto' : mode}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setLampOn((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer',
                lampOn
                  ? 'bg-[#FFD166]/22 text-[#FFD166]'
                  : 'bg-[#26164A] text-[#E8D9FF]/75'
              )}
            >
              <Lamp className="h-3 w-3" /> {lampOn ? 'Lamp On' : 'Lamp Off'}
            </button>

            <button
              type="button"
              onClick={() => setDrawer('pet')}
              className="inline-flex items-center gap-1 rounded-full bg-[#26164A] border border-[#E8D9FF]/18 px-2.5 py-1 text-[11px] font-semibold text-[#FFB2B5] hover:bg-[#331F63] cursor-pointer"
            >
              <Cat className="h-3 w-3" /> Pet
            </button>

            <button
              type="button"
              onClick={() => setDrawer('wardrobe')}
              className="inline-flex items-center gap-1 rounded-full bg-[#26164A] border border-[#E8D9FF]/18 px-2.5 py-1 text-[11px] font-semibold text-[#E8D9FF] hover:bg-[#331F63] cursor-pointer"
            >
              Wardrobe
            </button>

            {selectedDecorId && (
              <>
                <span className="h-4 w-px bg-[#E8D9FF]/18 mx-0.5" />
                <button
                  type="button"
                  onClick={() => handleLayerShift(selectedDecorId, 1)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#28194E] px-2.5 py-1 text-[11px] font-semibold text-[#FFD166] hover:bg-[#38236B] cursor-pointer"
                >
                  <ArrowUp className="h-3 w-3" /> Layer +
                </button>
                <button
                  type="button"
                  onClick={() => handleLayerShift(selectedDecorId, -1)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#28194E] px-2.5 py-1 text-[11px] font-semibold text-[#E8D9FF] hover:bg-[#38236B] cursor-pointer"
                >
                  <ArrowDown className="h-3 w-3" /> Layer -
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pushDecorSnapshot(decorDraftItems.filter((p) => p.itemId !== selectedDecorId));
                    setSelectedDecorId(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FF686B]/22 px-2.5 py-1 text-[11px] font-semibold text-[#FFB4B6] hover:bg-[#FF686B]/35 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#E8D9FF]/80 hover:bg-[#FFF9FC]/10 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Restore Default
            </button>
          </div>

          {/* Owned Placeable Decor & Upgrade Strip */}
          <div className="pointer-events-auto max-w-full overflow-x-auto flex items-center gap-1.5 rounded-2xl bg-[#160D30]/88 border border-[#E8D9FF]/20 px-3 py-2 backdrop-blur-md shadow-xl">
            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-[#E8D9FF]/75 pr-1">
              <Layers className="h-3.5 w-3.5 text-[#FFD166]" />
              Owned Items:
            </span>
            {ownedPlaceableCatalog.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setDecorationMode(false);
                  setShopInitialCategory('decorations');
                  setDrawer('shop');
                }}
                className="text-xs font-semibold text-[#FFD166] hover:underline cursor-pointer"
              >
                Visit Bloom Shop to unlock Indoor Plant (15 coins), Telescope (150), or Gaming Chair (180)
              </button>
            ) : (
              ownedPlaceableCatalog.map((item) => {
                const placed = decorDraftItems.some((p) => p.itemId === item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTogglePlaceItem(item)}
                    className={cn(
                      'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer',
                      placed
                        ? 'border-[#FFD166] bg-[#762BEE]/75 text-[#FFF9FC]'
                        : 'border-[#E8D9FF]/18 bg-[#241645] text-[#E8D9FF] hover:border-[#E8D9FF]/45'
                    )}
                  >
                    <span>{item.name}</span>
                    <span className="text-[10px] opacity-80">{placed ? 'Placed ✓' : '+ Place'}</span>
                  </button>
                );
              })
            )}
            {ownedThemesCatalog.map((themeItem) => {
              const activeTheme = decorDraftThemeId === themeItem.id;
              return (
                <button
                  key={themeItem.id}
                  type="button"
                  onClick={() =>
                    setDecorDraftThemeId(activeTheme ? 'default' : themeItem.id)
                  }
                  className={cn(
                    'shrink-0 inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer',
                    activeTheme
                      ? 'border-[#FF9B9E] bg-[#FF686B]/80 text-[#FFF9FC]'
                      : 'border-[#E8D9FF]/18 bg-[#241645] text-[#E8D9FF]'
                  )}
                >
                  {themeItem.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Rest Mode Banner OR Subtle Companion Dialogue Bubble (Hidden while Decorating) */}
      {!decorationMode &&
        (restMode ? (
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
        ))}

      {/* BOTTOM CENTER FLOATING DOCK: Focus | Journal | Inventory | Shop */}
      {!decorationMode && (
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
              onClick={() => {
                setShopInitialCategory('all');
                setDrawer((prev) => (prev === 'shop' ? null : 'shop'));
              }}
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
      )}

      {/* CHARACTER WARDROBE MODAL */}
      {drawer === 'wardrobe' && (
        <WardrobeModal
          companionName={profile.companionName}
          initialAppearance={companionProgression.appearance}
          inventory={inventory}
          coinBalance={bloomCoins}
          onSave={saveCharacterAppearance}
          onPurchaseItem={purchaseShopItem}
          onOpenShop={(cat) => {
            setShopInitialCategory(cat ?? 'outfits');
            setDrawer('shop');
          }}
          onClose={() => setDrawer(null)}
        />
      )}

      {/* ILLUSTRATED BLOOM SHOP & INVENTORY MODAL */}
      {(drawer === 'shop' || drawer === 'inventory') && (
        <BloomShopModal
          initialTab={drawer === 'inventory' ? 'inventory' : 'shop'}
          initialCategory={shopInitialCategory}
          wallet={wallet}
          transactions={coinTransactions}
          catalog={shopCatalog}
          inventory={inventory}
          placedItemIds={decorDraftItems.map((i) => i.itemId)}
          onPurchase={purchaseShopItem}
          onEquipToggle={handleShopEquipToggle}
          onPlaceInRoom={(itemId) => enterDecorationMode(itemId)}
          onClose={() => setDrawer(null)}
        />
      )}

      {/* SECONDARY ROOM CONTEXT DRAWERS: Window Scenery | Learning Goals | Engineering Bench | Pet Customizer */}
      {(drawer === 'window' || drawer === 'bookshelf' || drawer === 'workbench' || drawer === 'pet') && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#120926]/55 backdrop-blur-xs"
          onClick={() => setDrawer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[84dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#E8D9FF]/22 bg-[#1D1138]/96 text-[#FFF9FC] p-5 sm:p-6 shadow-[0_24px_60px_-14px_rgba(7,3,20,0.85)] space-y-5"
          >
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

            {drawer === 'pet' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cat className="h-4.5 w-4.5 text-[#FFB2B5]" />
                    <h2 className="font-editorial text-xl font-bold text-[#FFF9FC]">
                      Virtual Pet Companion
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    aria-label="Close pet panel"
                    className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <PetCustomizerPanel
                  pet={companionProgression.pet}
                  petActivity={naturalPetActivity}
                  inventory={inventory}
                  onUpdatePet={updateVirtualPet}
                  onSetActivity={setPetManualOverride}
                  onPurchaseItem={purchaseShopItem}
                />

                {/* Pose quick selector for companion room poses */}
                <div className="border-t border-[#E8D9FF]/14 pt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#E8D9FF]/75">Room Pose:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(MIRA_POSE_SPECS) as MiraPoseId[]).slice(0, 4).map((pKey) => (
                      <button
                        key={pKey}
                        type="button"
                        onClick={() => {
                          setRestMode(pKey === 'relaxing');
                          setOverridePose(pKey);
                        }}
                        className={cn(
                          'rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer',
                          activePose === pKey
                            ? 'bg-[#762BEE] text-[#FFF9FC]'
                            : 'bg-[#26164A] text-[#E8D9FF]'
                        )}
                      >
                        {MIRA_POSE_SPECS[pKey].label}
                      </button>
                    ))}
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
