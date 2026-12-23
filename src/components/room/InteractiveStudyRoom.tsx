import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Move, MoveHorizontal, Sparkles } from 'lucide-react';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import {
  ROOM_BASE_ASSETS,
  ROOM_EFFECT_ASSETS,
  ROOM_FURNITURE_THUMBS,
  ROOM_HOTSPOTS,
  ROOM_SCENERY_URLS,
  resolveMiraPoseFromCompanionState,
  type MiraPoseId,
  type RoomHotspotId,
} from '../../services/roomAssetManifest';
import { getRoomAtmosphereProfile } from '../../services/roomLighting';
import {
  DEFAULT_SHOP_CATALOG,
  clampRoomItemPlacement,
} from '../../services/shopCatalog';
import {
  getWallpaperById,
  resolveEffectiveWallpaperId,
} from '../../services/wallpaperCatalog';
import type {
  CharacterAppearance,
  CompanionOutfitId,
  CompanionState,
  PetActivityState,
  PlacedRoomItem,
  RoomLightingMode,
  ShopCatalogItem,
  VirtualPetPreferences,
  WallpaperPreferences,
} from '../../types';
import { cn } from '../../utils/cn';
import { MiraRoomCharacter } from './MiraRoomCharacter';
import { RoomPetSprite } from './RoomPetSprite';

interface InteractiveStudyRoomProps {
  wallpaper: WallpaperPreferences;
  companionName: string;
  companionVisible: boolean;
  companionOutfit: CompanionOutfitId;
  companionAppearance?: CharacterAppearance;
  companionActivity: CompanionState;
  overridePose?: MiraPoseId | null;
  animationsEnabled: boolean;
  lighting: RoomLightingMode;
  lampOn: boolean;
  restMode: boolean;
  customizeHighlight: boolean;
  decorationMode?: boolean;
  placedItems?: PlacedRoomItem[];
  activeRoomThemeId?: string;
  selectedDecorId?: string | null;
  shopCatalog?: ShopCatalogItem[];
  pet: VirtualPetPreferences;
  petActivity: PetActivityState;
  onHotspotClick: (id: RoomHotspotId) => void;
  onCharacterClick: () => void;
  onPetClick: () => void;
  onSelectDecorItem?: (itemId: string | null) => void;
  onDragDecorItem?: (itemId: string, xPct: number, yPct: number) => void;
  onDragEndDecorItem?: (itemId: string) => void;
}

const WINDOW_RAIN = [
  { left: '12%', delay: '0s', duration: '1.05s' },
  { left: '25%', delay: '0.4s', duration: '0.92s' },
  { left: '38%', delay: '0.18s', duration: '1.15s' },
  { left: '52%', delay: '0.6s', duration: '0.98s' },
  { left: '66%', delay: '0.28s', duration: '1.08s' },
  { left: '80%', delay: '0.5s', duration: '0.95s' },
];

const WINDOW_SNOW = [
  { left: '14%', delay: '0s', duration: '6.8s', size: '4px' },
  { left: '30%', delay: '1.6s', duration: '7.8s', size: '5px' },
  { left: '48%', delay: '0.8s', duration: '6.4s', size: '4px' },
  { left: '64%', delay: '2.4s', duration: '8.2s', size: '5px' },
  { left: '82%', delay: '1.1s', duration: '7.2s', size: '4px' },
];

const WINDOW_STARS = [
  { top: '16%', left: '20%', delay: '0s' },
  { top: '26%', left: '44%', delay: '0.9s' },
  { top: '14%', left: '70%', delay: '1.7s' },
  { top: '34%', left: '58%', delay: '0.5s' },
  { top: '22%', left: '85%', delay: '1.3s' },
];

const PROP_WIDTH_PCT: Record<string, number> = {
  'decor-indoor-plant': 11.5,
  'decor-telescope': 12.8,
  'furniture-gaming-chair': 13.8,
  'item-succulent': 8.2,
  'decor-sakura-mug': 6.8,
};

export function InteractiveStudyRoom({
  wallpaper,
  companionName,
  companionVisible,
  companionOutfit,
  companionAppearance,
  companionActivity,
  overridePose,
  animationsEnabled,
  lighting,
  lampOn,
  restMode,
  customizeHighlight,
  decorationMode = false,
  placedItems = [],
  activeRoomThemeId = 'default',
  selectedDecorId = null,
  shopCatalog = DEFAULT_SHOP_CATALOG,
  pet,
  petActivity,
  onHotspotClick,
  onCharacterClick,
  onPetClick,
  onSelectDecorItem,
  onDragDecorItem,
  onDragEndDecorItem,
}: InteractiveStudyRoomProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [hoveredHotspot, setHoveredHotspot] = useState<RoomHotspotId | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showSwipeHint, setShowSwipeHint] = useState(true);
  const osReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const centerRoom = () => {
      if (el.scrollWidth > el.clientWidth + 4) {
        el.scrollLeft = Math.round((el.scrollWidth - el.clientWidth) * 0.48);
      }
    };
    centerRoom();
    window.addEventListener('resize', centerRoom);
    const timer = window.setTimeout(() => setShowSwipeHint(false), 3800);
    return () => {
      window.removeEventListener('resize', centerRoom);
      window.clearTimeout(timer);
    };
  }, []);

  const atmosphere = useMemo(
    () => getRoomAtmosphereProfile(lighting, lampOn),
    [lighting, lampOn]
  );

  const effectiveWallpaperId = resolveEffectiveWallpaperId(wallpaper, 'home');
  const presetMeta = getWallpaperById(effectiveWallpaperId);
  const sceneryUrl =
    effectiveWallpaperId === 'custom' && wallpaper.customWallpaperUrl
      ? wallpaper.customWallpaperUrl
      : ROOM_SCENERY_URLS[
          effectiveWallpaperId === 'custom' ? 'sunset-dreams' : effectiveWallpaperId
        ] ?? ROOM_SCENERY_URLS['sunset-dreams'];

  const weatherKind = presetMeta?.atmosphericEffect ?? 'sunset';
  const motionActive =
    animationsEnabled &&
    !wallpaper.lowPowerMode &&
    wallpaper.motionEnabled &&
    wallpaper.animationIntensity !== 'off' &&
    !osReducedMotion;

  const activePose: MiraPoseId = restMode
    ? 'relaxing'
    : overridePose ?? resolveMiraPoseFromCompanionState(companionActivity);

  const catalogById = useMemo(
    () => new Map(shopCatalog.map((c) => [c.id, c])),
    [shopCatalog]
  );

  const hasBookshelfUpgrade = placedItems.some(
    (p) => p.itemId === 'furniture-bookshelf-upgrade'
  );
  const hasWorkbenchUpgrade = placedItems.some(
    (p) => p.itemId === 'furniture-workbench-upgrade'
  );
  const hasMoonLampUpgrade = placedItems.some(
    (p) => p.itemId === 'lighting-moon-lamp'
  );
  const hasFairyGarland = placedItems.some(
    (p) => p.itemId === 'item-fairy-lights'
  );

  const computeStagePct = useCallback((clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      rawX: ((clientX - rect.left) / rect.width) * 100,
      rawY: ((clientY - rect.top) / rect.height) * 100,
    };
  }, []);

  const standalonePlacedItems = useMemo(
    () =>
      placedItems.filter((item) => {
        const def = catalogById.get(item.itemId);
        return def?.roomPlacement?.mode === 'standalone';
      }),
    [placedItems, catalogById]
  );

  return (
    <div
      ref={scrollContainerRef}
      onScroll={() => {
        if (showSwipeHint) setShowSwipeHint(false);
      }}
      aria-label="Interactive anime bedroom study environment"
      className={cn(
        'relative h-dvh w-full overflow-x-auto overflow-y-hidden bg-[#120926] flex items-center select-none',
        draggingId ? 'touch-none' : 'touch-pan-x'
      )}
    >
      {/* Mobile subtle panoramic swipe cue */}
      {showSwipeHint && !decorationMode && (
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1.5 rounded-full bg-[#160D30]/80 border border-[#E8D9FF]/25 px-3 py-1 text-[11px] font-medium text-[#FFF9FC] backdrop-blur-md shadow-md"
        >
          <MoveHorizontal className="h-3.5 w-3.5 text-[#FF9B9E]" />
          <span>Swipe to explore room</span>
        </div>
      )}

      {/* Preserved 16:9 Panoramic Room Coordinate Stage */}
      <div
        ref={stageRef}
        onClick={() => {
          if (decorationMode) onSelectDecorItem?.(null);
        }}
        className="relative m-auto shrink-0 aspect-[16/9] h-full md:h-auto md:w-full md:min-h-full overflow-hidden"
        style={{
          minWidth: 'calc(100dvh * 16 / 9)',
        }}
      >
        {/* LAYER 0: Interchangeable Window Scenery */}
        <div
          aria-hidden="true"
          style={{
            left: '28%',
            top: '0%',
            width: '51%',
            height: '47%',
            filter: `brightness(${atmosphere.windowBrightness * (wallpaper.brightness || 0.94)}) blur(${wallpaper.blur || 0}px)`,
          }}
          className="absolute z-0 overflow-hidden bg-[#160D30] transition-[filter] duration-700"
        >
          <img
            src={sceneryUrl}
            alt=""
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover object-top scale-[1.14] transition-opacity duration-500"
          />

          {motionActive && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {weatherKind === 'rain' &&
                WINDOW_RAIN.map((drop, i) => (
                  <span
                    key={i}
                    className="wallpaper-anim absolute -top-8 w-[1.5px] h-10 rounded-full bg-gradient-to-b from-transparent via-[#E8D9FF]/80 to-[#FF686B]/55"
                    style={{
                      left: drop.left,
                      animation: `bloomRainFall ${drop.duration} linear ${drop.delay} infinite`,
                    }}
                  />
                ))}
              {weatherKind === 'winter' &&
                WINDOW_SNOW.map((flake, i) => (
                  <span
                    key={i}
                    className="wallpaper-anim absolute -top-4 rounded-full bg-[#FFF9FC]/90"
                    style={{
                      left: flake.left,
                      width: flake.size,
                      height: flake.size,
                      animation: `bloomSnowFall ${flake.duration} linear ${flake.delay} infinite`,
                    }}
                  />
                ))}
              {weatherKind === 'galaxy' &&
                WINDOW_STARS.map((star, i) => (
                  <span
                    key={i}
                    className="wallpaper-anim absolute h-1 w-1 rounded-full bg-[#FFF9FC] shadow-[0_0_8px_#E8D9FF]"
                    style={{
                      top: star.top,
                      left: star.left,
                      animation: `bloomTwinkle 3.2s ease-in-out ${star.delay} infinite`,
                    }}
                  />
                ))}
            </div>
          )}
        </div>

        {/* LAYER 1: Sunlight Rays Entering Window */}
        <img
          src={ROOM_EFFECT_ASSETS.sunlightVeil}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          style={{ opacity: atmosphere.sunbeamOpacity }}
          className="pointer-events-none absolute left-[24%] top-[6%] w-[44%] h-[68%] z-10 object-cover mix-blend-screen transition-opacity duration-700"
        />

        {/* LAYER 2: Grounded Architectural Anime Study Bedroom Shell */}
        <img
          src={ROOM_BASE_ASSETS.shellUrl}
          alt="Cozy anime study bedroom with bed, bookshelf, wooden study desk, window, moon lamp, and electronics workbench"
          loading="eager"
          decoding="async"
          draggable={false}
          style={{ filter: atmosphere.sceneFilter }}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full object-fill transition-[filter] duration-700"
        />

        {/* LAYER 3: Atmospheric Lighting & Premium Room Theme Glaze */}
        <div
          aria-hidden="true"
          style={{
            background: restMode
              ? 'radial-gradient(circle at 18% 66%, rgba(255, 198, 130, 0.14) 0%, rgba(18, 10, 42, 0.56) 65%)'
              : activeRoomThemeId === 'theme-starlight-observatory'
                ? 'radial-gradient(circle at 52% 24%, rgba(118, 43, 238, 0.22) 0%, rgba(20, 12, 48, 0.34) 70%)'
                : activeRoomThemeId === 'theme-sakura-tea-study'
                  ? 'radial-gradient(circle at 46% 32%, rgba(255, 130, 152, 0.20) 0%, rgba(36, 15, 48, 0.24) 72%)'
                  : atmosphere.ambientTintGradient,
          }}
          className="pointer-events-none absolute inset-0 z-25 transition-all duration-700"
        />

        {/* LAYER 4: Moon Lamp, Bookshelf Upgrade, Workbench Upgrade & Overhead Fairy Lights */}
        <img
          src={ROOM_EFFECT_ASSETS.moonLampGlow}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          style={{
            opacity: hasMoonLampUpgrade
              ? Math.min(1, atmosphere.lampGlowOpacity + 0.24)
              : atmosphere.lampGlowOpacity,
          }}
          className="pointer-events-none absolute left-[63%] top-[27%] w-[18%] aspect-square z-25 mix-blend-screen transition-opacity duration-500"
        />

        <span
          aria-hidden="true"
          style={{
            opacity: hasWorkbenchUpgrade
              ? Math.min(1, atmosphere.workbenchGlowOpacity + 0.42)
              : atmosphere.workbenchGlowOpacity,
          }}
          className="pointer-events-none absolute right-[1%] top-[41%] h-[14%] w-[10%] rounded-full bg-[#52E5FF]/28 blur-xl z-25 transition-opacity duration-500"
        />

        <span
          aria-hidden="true"
          style={{
            opacity: hasBookshelfUpgrade
              ? Math.min(1, atmosphere.fairyLightOpacity + 0.38)
              : atmosphere.fairyLightOpacity,
          }}
          className="pointer-events-none absolute left-[9%] top-[8%] h-[34%] w-[14%] rounded-full bg-[#FFD28E]/24 blur-2xl z-25 transition-opacity duration-500"
        />

        {hasFairyGarland && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[28%] top-[2%] w-[49%] h-[8%] z-26 flex items-start justify-around px-2"
          >
            {Array.from({ length: 11 }).map((_, idx) => (
              <span
                key={idx}
                style={{ transform: `translateY(${idx % 2 === 0 ? 4 : 9}px)` }}
                className="h-2 w-2 rounded-full bg-[#FFE39A] shadow-[0_0_10px_#FFD166]"
              />
            ))}
          </div>
        )}

        {/* LAYER 5: Grounded Interactive Companion (Mira) & Virtual Pet */}
        {companionVisible && (
          <MiraRoomCharacter
            name={companionName}
            pose={activePose}
            outfitId={companionOutfit}
            appearance={companionAppearance}
            animationsEnabled={animationsEnabled && !wallpaper.lowPowerMode}
            nightLit={atmosphere.phase === 'night'}
            highlightInteractive={customizeHighlight}
            onClick={() => {
              if (!decorationMode) onCharacterClick();
            }}
          />
        )}

        {pet.enabled && (
          <RoomPetSprite
            name={pet.name}
            species={pet.species}
            coat={pet.coat}
            accessory={pet.accessory}
            activity={petActivity}
            animationsEnabled={animationsEnabled && !wallpaper.lowPowerMode}
            nightLit={atmosphere.phase === 'night'}
            highlightInteractive={customizeHighlight}
            onClick={() => {
              if (!decorationMode) onPetClick();
            }}
          />
        )}

        {/* LAYER 5.5: Movable Standalone Purchased Decor & Furniture */}
        {standalonePlacedItems.map((placed) => {
          const def = catalogById.get(placed.itemId);
          const spriteSrc = def?.assetPath ?? ROOM_FURNITURE_THUMBS[placed.itemId];
          if (!def || !spriteSrc) return null;

          const clamped = clampRoomItemPlacement(
            placed.itemId,
            placed.xPct,
            placed.yPct,
            placed.zIndex
          );
          const widthPct = PROP_WIDTH_PCT[placed.itemId] ?? 10;
          const isSelected = decorationMode && selectedDecorId === placed.itemId;
          const isDragging = draggingId === placed.itemId;
          const flipHorizontal = placed.itemId === 'furniture-gaming-chair';

          return (
            <div
              key={placed.itemId}
              role={decorationMode ? 'button' : undefined}
              tabIndex={decorationMode ? 0 : undefined}
              aria-label={
                decorationMode
                  ? `${def.name} placed at ${Math.round(clamped.xPct)}%, ${Math.round(clamped.yPct)}% — drag to reposition`
                  : def.name
              }
              onClick={(e) => {
                if (!decorationMode) return;
                e.stopPropagation();
                onSelectDecorItem?.(placed.itemId);
              }}
              onPointerDown={(e) => {
                if (!decorationMode) return;
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                onSelectDecorItem?.(placed.itemId);
                setDraggingId(placed.itemId);
              }}
              onPointerMove={(e) => {
                if (!decorationMode || draggingId !== placed.itemId) return;
                const coords = computeStagePct(e.clientX, e.clientY);
                if (!coords) return;
                onDragDecorItem?.(placed.itemId, coords.rawX, coords.rawY);
              }}
              onPointerUp={(e) => {
                if (draggingId !== placed.itemId) return;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                setDraggingId(null);
                onDragEndDecorItem?.(placed.itemId);
              }}
              onPointerCancel={() => {
                if (draggingId === placed.itemId) {
                  setDraggingId(null);
                  onDragEndDecorItem?.(placed.itemId);
                }
              }}
              style={{
                left: `${clamped.xPct}%`,
                top: `${clamped.yPct}%`,
                width: `${widthPct}%`,
                zIndex: clamped.zIndex ?? 34,
              }}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2 select-none transition-[box-shadow,transform] duration-150',
                decorationMode
                  ? 'cursor-grab active:cursor-grabbing touch-none'
                  : 'pointer-events-none',
                isSelected &&
                  'ring-2 ring-dashed ring-[#FFD166] rounded-2xl bg-[#762BEE]/12 p-1 shadow-[0_0_24px_rgba(255,209,102,0.35)]',
                isDragging && 'scale-[1.03]'
              )}
            >
              {/* Grounded contact shadow anchoring movable item to wood planks or carpet */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[78%] h-3 rounded-full bg-[#160D30]/45 blur-sm"
              />

              <img
                src={spriteSrc}
                alt={def.name}
                draggable={false}
                style={{
                  filter:
                    atmosphere.phase === 'night'
                      ? 'brightness(0.86) contrast(1.04) drop-shadow(0 6px 14px rgba(22,13,48,0.45))'
                      : 'drop-shadow(0 6px 12px rgba(22,13,48,0.34))',
                }}
                className={cn('block w-full h-auto', flipHorizontal && '-scale-x-100')}
              />

              {/* Placement Preview Indicator while Selected / Dragging */}
              {isSelected && (
                <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-1 rounded-full bg-[#160D30]/92 border border-[#FFD166]/45 px-2.5 py-0.5 text-[10px] font-bold text-[#FFF9FC] shadow-md">
                  <Move className="h-2.5 w-2.5 text-[#FFD166]" />
                  {def.name} · {Math.round(clamped.xPct)}%, {Math.round(clamped.yPct)}% · Z{clamped.zIndex}
                </span>
              )}
            </div>
          );
        })}

        {/* LAYER 6: Keyboard-Accessible Grounded Object Hotspots (suspended during drag-decor mode) */}
        {!decorationMode &&
          ROOM_HOTSPOTS.map((spot) => {
            const isHovered = hoveredHotspot === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => onHotspotClick(spot.id)}
                onMouseEnter={() => setHoveredHotspot(spot.id)}
                onMouseLeave={() => setHoveredHotspot(null)}
                onFocus={() => setHoveredHotspot(spot.id)}
                onBlur={() => setHoveredHotspot(null)}
                aria-label={`${spot.title}: ${spot.actionLabel}`}
                style={{
                  left: `${spot.xPct}%`,
                  top: `${spot.yPct}%`,
                  width: `${spot.widthPct}%`,
                  height: `${spot.heightPct}%`,
                }}
                className={cn(
                  'group absolute z-28 rounded-2xl cursor-pointer transition-all duration-200 focus-visible:outline-none',
                  'hover:bg-[#FFF9FC]/[0.06] hover:ring-1 hover:ring-[#FFE3AE]/60',
                  'focus-visible:bg-[#762BEE]/16 focus-visible:ring-2 focus-visible:ring-[#FFF9FC]',
                  customizeHighlight &&
                    'bg-[#762BEE]/[0.08] ring-1 ring-dashed ring-[#E8D9FF]/65'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full transition-all duration-200',
                    customizeHighlight || isHovered
                      ? 'opacity-100 scale-100 bg-[#FFE49E] text-[#211441] shadow-[0_0_12px_rgba(255,228,158,0.85)]'
                      : spot.id === 'laptop' || spot.id === 'lamp' || spot.id === 'workbench'
                        ? 'opacity-75 scale-90 text-[#FFE8A3] drop-shadow-[0_0_6px_rgba(255,232,163,0.9)]'
                        : 'opacity-0'
                  )}
                >
                  <Sparkles className="h-3 w-3" />
                </span>

                <span
                  className={cn(
                    'pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-2 whitespace-nowrap',
                    'rounded-full bg-[#160D30]/85 border border-[#E8D9FF]/28 px-3 py-1 text-[11px] font-semibold text-[#FFF9FC] backdrop-blur-md shadow-lg',
                    'transition-all duration-150',
                    isHovered || customizeHighlight
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-1'
                  )}
                >
                  {spot.title} · <span className="text-[#FFD9A0]">{spot.actionLabel}</span>
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
}
