import { useEffect, useMemo, useRef, useState } from 'react';
import { MoveHorizontal, Sparkles } from 'lucide-react';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import {
  ROOM_BASE_ASSETS,
  ROOM_EFFECT_ASSETS,
  ROOM_HOTSPOTS,
  ROOM_SCENERY_URLS,
  resolveMiraPoseFromCompanionState,
  type MiraPoseId,
  type RoomHotspotId,
} from '../../services/roomAssetManifest';
import { getRoomAtmosphereProfile } from '../../services/roomLighting';
import {
  getWallpaperById,
  resolveEffectiveWallpaperId,
} from '../../services/wallpaperCatalog';
import type {
  CompanionOutfitId,
  CompanionState,
  PetActivityState,
  RoomLightingMode,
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
  companionActivity: CompanionState;
  overridePose?: MiraPoseId | null;
  animationsEnabled: boolean;
  lighting: RoomLightingMode;
  lampOn: boolean;
  restMode: boolean;
  customizeHighlight: boolean;
  pet: VirtualPetPreferences;
  petActivity: PetActivityState;
  onHotspotClick: (id: RoomHotspotId) => void;
  onCharacterClick: () => void;
  onPetClick: () => void;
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

export function InteractiveStudyRoom({
  wallpaper,
  companionName,
  companionVisible,
  companionOutfit,
  companionActivity,
  overridePose,
  animationsEnabled,
  lighting,
  lampOn,
  restMode,
  customizeHighlight,
  pet,
  petActivity,
  onHotspotClick,
  onCharacterClick,
  onPetClick,
}: InteractiveStudyRoomProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredHotspot, setHoveredHotspot] = useState<RoomHotspotId | null>(null);
  const [showSwipeHint, setShowSwipeHint] = useState(true);
  const osReducedMotion = usePrefersReducedMotion();

  // Center narrow-viewport horizontal scroll gently on the desk & Mira initially & on breakpoint resize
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

  return (
    <div
      ref={scrollContainerRef}
      onScroll={() => {
        if (showSwipeHint) setShowSwipeHint(false);
      }}
      aria-label="Interactive anime bedroom study environment"
      className="relative h-dvh w-full overflow-x-auto overflow-y-hidden bg-[#120926] touch-pan-x flex items-center select-none"
    >
      {/* Mobile subtle panoramic swipe cue (disappears on scroll or after 3.8s) */}
      {showSwipeHint && (
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1.5 rounded-full bg-[#160D30]/80 border border-[#E8D9FF]/25 px-3 py-1 text-[11px] font-medium text-[#FFF9FC] backdrop-blur-md shadow-md"
        >
          <MoveHorizontal className="h-3.5 w-3.5 text-[#FF9B9E]" />
          <span>Swipe to explore room</span>
        </div>
      )}

      {/* Preserved 16:9 Panoramic Room Coordinate Stage (Zero Artwork Stretching) */}
      <div
        className="relative m-auto shrink-0 aspect-[16/9] h-full md:h-auto md:w-full md:min-h-full overflow-hidden"
        style={{
          minWidth: 'calc(100dvh * 16 / 9)',
        }}
      >
        {/* LAYER 0: Interchangeable Window Scenery behind open wood casements */}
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

          {/* Scenery-Matched Window Atmosphere */}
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

        {/* LAYER 3: Local-Time & Rest Mode Atmospheric Lighting Overlay */}
        <div
          aria-hidden="true"
          style={{
            background: restMode
              ? 'radial-gradient(circle at 18% 66%, rgba(255, 198, 130, 0.14) 0%, rgba(18, 10, 42, 0.56) 65%)'
              : atmosphere.ambientTintGradient,
          }}
          className="pointer-events-none absolute inset-0 z-25 transition-all duration-700"
        />

        {/* LAYER 4: Moon Lamp, Fairy String Lights & Workbench Oscilloscope Warmth */}
        <img
          src={ROOM_EFFECT_ASSETS.moonLampGlow}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          style={{ opacity: atmosphere.lampGlowOpacity }}
          className="pointer-events-none absolute left-[63%] top-[27%] w-[18%] aspect-square z-25 mix-blend-screen transition-opacity duration-500"
        />

        <span
          aria-hidden="true"
          style={{ opacity: atmosphere.workbenchGlowOpacity }}
          className="pointer-events-none absolute right-[1%] top-[41%] h-[13%] w-[9%] rounded-full bg-[#52E5FF]/24 blur-xl z-25 transition-opacity duration-500"
        />

        <span
          aria-hidden="true"
          style={{ opacity: atmosphere.fairyLightOpacity }}
          className="pointer-events-none absolute left-[9%] top-[8%] h-[32%] w-[13%] rounded-full bg-[#FFD28E]/18 blur-2xl z-25 transition-opacity duration-500"
        />

        {/* LAYER 5: Grounded Interactive Anime Companion (Mira) & Virtual Pet (Mochi) */}
        {companionVisible && (
          <MiraRoomCharacter
            name={companionName}
            pose={activePose}
            outfitId={companionOutfit}
            animationsEnabled={animationsEnabled && !wallpaper.lowPowerMode}
            nightLit={atmosphere.phase === 'night'}
            highlightInteractive={customizeHighlight}
            onClick={onCharacterClick}
          />
        )}

        {pet.enabled && (
          <RoomPetSprite
            name={pet.name}
            coat={pet.coat}
            activity={petActivity}
            animationsEnabled={animationsEnabled && !wallpaper.lowPowerMode}
            nightLit={atmosphere.phase === 'night'}
            highlightInteractive={customizeHighlight}
            onClick={onPetClick}
          />
        )}

        {/* LAYER 6: Keyboard-Accessible Grounded Object Hotspots */}
        {ROOM_HOTSPOTS.map((spot) => {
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
              {/* Subtle tactile sparkle pin shown delicately on Laptop / Lamp / Workbench or hover */}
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

              {/* Clean Floating Label Pill on Hover or Focus */}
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
