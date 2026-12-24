import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Image as ImageIcon,
  MoveHorizontal,
  Sparkles,
  Sprout,
  Timer,
} from 'lucide-react';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import {
  PROGRESSIVE_ROOM_HOTSPOTS,
  PROGRESSIVE_ROOM_THEMES,
  type ProgressiveRoomHotspotId,
} from '../../services/roomProgression';
import { resolveEffectiveWallpaperId } from '../../services/wallpaperCatalog';
import type {
  ProgressiveRoomStage,
  ProgressiveRoomTheme,
  WallpaperPreferences,
} from '../../types';
import { cn } from '../../utils/cn';

interface ProgressiveStudyRoomProps {
  roomTheme: ProgressiveRoomTheme;
  stage: ProgressiveRoomStage;
  companionName: string;
  wallpaper: WallpaperPreferences;
  animationsEnabled: boolean;
  showAllLabels: boolean;
  activeHotspot: ProgressiveRoomHotspotId | null;
  onHotspotActivate: (id: ProgressiveRoomHotspotId) => void;
}

const HOTSPOT_ICONS: Record<ProgressiveRoomHotspotId, typeof Timer> = {
  laptop: Timer,
  diary: BookOpen,
  calendar: CalendarDays,
  bookshelf: BarChart3,
  window: ImageIcon,
  plant: Sprout,
  character: Sparkles,
};

const SUNLIGHT_DUST_MOTES = [
  { left: '46%', top: '36%', delay: '0s', duration: '6.8s', size: '3px' },
  { left: '51%', top: '44%', delay: '1.2s', duration: '7.4s', size: '2.5px' },
  { left: '56%', top: '31%', delay: '2.4s', duration: '6.2s', size: '2px' },
  { left: '61%', top: '52%', delay: '0.7s', duration: '7.8s', size: '3px' },
  { left: '49%', top: '60%', delay: '1.9s', duration: '6.5s', size: '2px' },
  { left: '58%', top: '66%', delay: '3.1s', duration: '7.2s', size: '2.5px' },
  { left: '64%', top: '43%', delay: '0.4s', duration: '6.9s', size: '2px' },
  { left: '44%', top: '49%', delay: '2.8s', duration: '7.5s', size: '2.5px' },
];

const DISTANT_CITY_LIGHTS = [
  { left: '48.4%', top: '42.8%', delay: '0s', duration: '4.8s' },
  { left: '53.2%', top: '46.2%', delay: '1.4s', duration: '5.6s' },
  { left: '57.6%', top: '41.4%', delay: '2.6s', duration: '5.2s' },
  { left: '62.8%', top: '45.0%', delay: '0.8s', duration: '6.1s' },
  { left: '69.4%', top: '43.6%', delay: '2.1s', duration: '4.9s' },
];

const WINDOW_RAIN_WISPS = [
  { left: '48%', delay: '0s', duration: '1.15s' },
  { left: '56%', delay: '0.4s', duration: '1.05s' },
  { left: '65%', delay: '0.2s', duration: '1.22s' },
  { left: '72%', delay: '0.6s', duration: '1.08s' },
];

const WINDOW_SNOW_WISPS = [
  { left: '49%', delay: '0s', duration: '7.2s', size: '3.5px' },
  { left: '58%', delay: '1.6s', duration: '8.0s', size: '4px' },
  { left: '67%', delay: '0.9s', duration: '7.6s', size: '3.5px' },
];

const STAGE3_FAIRY_GLOWS = [
  { left: '19%', top: '12%', delay: '0s' },
  { left: '34%', top: '7.5%', delay: '0.9s' },
  { left: '54%', top: '6.5%', delay: '1.7s' },
  { left: '74%', top: '9.5%', delay: '0.5s' },
  { left: '88%', top: '14.5%', delay: '1.3s' },
];

function resolveSubtleTimeLightFilter(hour: number): string {
  if (hour >= 6 && hour < 11) {
    return 'brightness(1.03) saturate(1.02)';
  }
  if (hour >= 11 && hour < 16) {
    return 'brightness(1.01) saturate(1.0)';
  }
  if (hour >= 16 && hour < 20) {
    return 'brightness(1.0) saturate(1.04)';
  }
  return 'brightness(0.95) contrast(1.02)';
}

export function ProgressiveStudyRoom({
  roomTheme,
  stage,
  companionName,
  wallpaper,
  animationsEnabled,
  showAllLabels,
  activeHotspot,
  onHotspotActivate,
}: ProgressiveStudyRoomProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<ProgressiveRoomHotspotId | null>(null);
  const [showTouchHint, setShowTouchHint] = useState(true);
  const [currentHour, setCurrentHour] = useState<number>(() => new Date().getHours());
  const osReducedMotion = usePrefersReducedMotion();

  const themeDef = PROGRESSIVE_ROOM_THEMES[roomTheme] ?? PROGRESSIVE_ROOM_THEMES.floral;
  const stageImageUrl = themeDef.stageImages[stage] ?? themeDef.stageImages[1];

  const effectiveWallpaperId = resolveEffectiveWallpaperId(wallpaper, 'home');
  const motionActive =
    animationsEnabled &&
    !wallpaper.lowPowerMode &&
    wallpaper.motionEnabled &&
    wallpaper.animationIntensity !== 'off' &&
    !osReducedMotion;

  useEffect(() => {
    const id = window.setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const centerScene = () => {
      if (el.scrollWidth > el.clientWidth + 4) {
        el.scrollLeft = Math.round((el.scrollWidth - el.clientWidth) * 0.44);
      }
    };
    centerScene();
    window.addEventListener('resize', centerScene);
    const hideTimer = window.setTimeout(() => setShowTouchHint(false), 3200);
    return () => {
      window.removeEventListener('resize', centerScene);
      window.clearTimeout(hideTimer);
    };
  }, [roomTheme, stage]);

  const timeLightingFilter = resolveSubtleTimeLightFilter(currentHour);
  const mugSteamLeft = roomTheme === 'astronomy' ? '47.4%' : '46.5%';

  return (
    <div
      ref={scrollContainerRef}
      onScroll={() => {
        if (showTouchHint) setShowTouchHint(false);
      }}
      aria-label={`${themeDef.name} interactive room, stage ${stage}`}
      className="relative h-dvh w-full overflow-x-auto overflow-y-hidden bg-[#160D30] flex items-center justify-start md:justify-center select-none touch-pan-x"
    >
      {/* Subtle mobile swipe hint — never shown on desktop */}
      {showTouchHint && (
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1.5 rounded-full bg-[#160D30]/75 border border-[#FFF9FC]/15 px-3 py-1 text-[11px] font-medium text-[#FFF9FC]/90 backdrop-blur-md"
        >
          <MoveHorizontal className="h-3.5 w-3.5 text-[#FFD166]" />
          <span>Swipe to explore</span>
        </div>
      )}

      {/*
        Exact 16:9 composition frame:
        - Desktop/Tablet: fits completely inside the viewport with min(100%, calc(100dvh * 16/9))
          so artwork aspect ratio is never warped, stretched, zoomed excessively, or clipped.
        - Mobile (<768px): keeps natural clamp height (320px–470px) so touch targets stay roomy
          without excessive 4x zoom/cropping, while panning cleanly inside this scroll stage.
      */}
      <div className="bloom-room-stage relative m-auto shrink-0 overflow-hidden shadow-[0_24px_80px_-20px_rgba(0,0,0,0.75)]">
        <img
          src={stageImageUrl}
          alt={`${themeDef.name} — Stage ${stage}`}
          loading="eager"
          decoding="async"
          style={{
            filter: timeLightingFilter,
            transition: 'filter 900ms ease',
          }}
          className="h-full w-full object-contain select-none pointer-events-none"
        />

        {/* Ambient environmental life (never overlays character/window with dark boxes) */}
        {motionActive && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* Subtle sunlight ray shimmer across desk (non-darkening light wash only) */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  currentHour >= 20 || currentHour < 6
                    ? 'radial-gradient(ellipse at 32% 48%, rgba(255, 206, 130, 0.06) 0%, transparent 52%)'
                    : 'radial-gradient(ellipse at 60% 34%, rgba(255, 214, 168, 0.08) 0%, transparent 54%)',
              }}
            />

            {/* Floating sunlit dust particles */}
            {SUNLIGHT_DUST_MOTES.map((mote, i) => (
              <span
                key={`dust-${i}`}
                className="wallpaper-anim absolute rounded-full bg-[#FFE9BD]/70"
                style={{
                  left: mote.left,
                  top: mote.top,
                  width: mote.size,
                  height: mote.size,
                  animation: `bloomSunMote ${mote.duration} ease-in-out ${mote.delay} infinite`,
                }}
              />
            ))}

            {/* Gentle coffee mug steam curls */}
            <span
              className="wallpaper-anim absolute top-[52.8%] h-7 w-2.5 rounded-full bg-[#FFF9FC]/24 blur-[3px]"
              style={{
                left: mugSteamLeft,
                animation: 'bloomSteamRise 4.8s ease-in-out infinite',
              }}
            />
            <span
              className="wallpaper-anim absolute top-[52%] h-5 w-2 rounded-full bg-[#FFF9FC]/18 blur-[2.5px]"
              style={{
                left: `calc(${mugSteamLeft} + 0.5%)`,
                animation: 'bloomSteamRise 5.6s ease-in-out 1.8s infinite',
              }}
            />

            {/* Distant city skyline subtle twinkles inside upper window skyline */}
            {DISTANT_CITY_LIGHTS.map((pt, i) => (
              <span
                key={`city-${i}`}
                className="wallpaper-anim absolute h-[2px] w-[2px] rounded-full bg-[#FFE8B6] shadow-[0_0_6px_rgba(255,222,162,0.7)]"
                style={{
                  left: pt.left,
                  top: pt.top,
                  animation: `bloomCityTwinkle ${pt.duration} ease-in-out ${pt.delay} infinite`,
                }}
              />
            ))}

            {/* Optional subtle weather wisps without any dark window overlay */}
            {effectiveWallpaperId === 'rainy-tokyo' &&
              WINDOW_RAIN_WISPS.map((drop, i) => (
                <span
                  key={`rain-${i}`}
                  className="wallpaper-anim absolute top-[12%] h-7 w-[1px] rounded-full bg-gradient-to-b from-transparent via-[#FFF9FC]/35 to-transparent"
                  style={{
                    left: drop.left,
                    animation: `bloomRainFall ${drop.duration} linear ${drop.delay} infinite`,
                  }}
                />
              ))}

            {effectiveWallpaperId === 'winter-cabin' &&
              WINDOW_SNOW_WISPS.map((flake, i) => (
                <span
                  key={`snow-${i}`}
                  className="wallpaper-anim absolute top-[10%] rounded-full bg-[#FFF9FC]/55"
                  style={{
                    left: flake.left,
                    width: flake.size,
                    height: flake.size,
                    animation: `bloomSnowFall ${flake.duration} linear ${flake.delay} infinite`,
                  }}
                />
              ))}

            {/* Gentle warm fairy-light shimmer at Stage 3 */}
            {stage >= 3 &&
              STAGE3_FAIRY_GLOWS.map((sp, i) => (
                <span
                  key={`fairy-${i}`}
                  className="wallpaper-anim absolute h-2 w-2 rounded-full bg-[#FFE7A6]/65 blur-[2px]"
                  style={{
                    left: sp.left,
                    top: sp.top,
                    animation: `bloomCityTwinkle 4.2s ease-in-out ${sp.delay} infinite`,
                  }}
                />
              ))}
          </div>
        )}

        {/* Invisible Accessible Object Hotspots — zero visible dots or boxes by default */}
        {PROGRESSIVE_ROOM_HOTSPOTS.map((hotspot) => {
          const Icon = HOTSPOT_ICONS[hotspot.id];
          const isHovered = hoveredId === hotspot.id;
          const isActive = activeHotspot === hotspot.id;
          const labelVisible = showAllLabels || isHovered || isActive;
          const resolvedAriaName =
            hotspot.id === 'character'
              ? companionName.trim() || 'Companion'
              : hotspot.label;
          const resolvedPillLabel =
            hotspot.id === 'character'
              ? companionName.trim() || 'Companion'
              : hotspot.pillLabel;

          return (
            <button
              key={hotspot.id}
              type="button"
              onClick={() => onHotspotActivate(hotspot.id)}
              onMouseEnter={() => setHoveredId(hotspot.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === hotspot.id ? null : prev))}
              aria-label={`${resolvedAriaName}: ${hotspot.description}`}
              aria-pressed={isActive}
              style={{
                left: `${hotspot.leftPct}%`,
                top: `${hotspot.topPct}%`,
                width: `${hotspot.widthPct}%`,
                height: `${hotspot.heightPct}%`,
              }}
              className="group absolute z-20 bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF9FC]/85 focus-visible:ring-offset-0 rounded-xl"
            >
              {/* Subtle soft localized warm glow around object edge ONLY on hover/focus/active */}
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300',
                  isHovered || isActive ? 'opacity-100' : 'opacity-0 group-focus-visible:opacity-100'
                )}
                style={{
                  background:
                    'radial-gradient(circle at center, rgba(255, 240, 208, 0.16) 0%, transparent 66%)',
                }}
              />

              {/* Concise floating label revealed seamlessly on hover, focus, tap, or Show Labels */}
              <span
                style={{
                  left: `${hotspot.anchorDotPct.x}%`,
                  top: `${hotspot.anchorDotPct.y}%`,
                }}
                className={cn(
                  'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#FFF9FC]/30 bg-[#1B0F38]/82 px-2.5 py-1 text-[11px] font-semibold text-[#FFF9FC] backdrop-blur-md shadow-[0_8px_20px_-6px_rgba(12,6,28,0.65)] transition-all duration-200',
                  labelVisible
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-95 group-focus-visible:opacity-100 group-focus-visible:scale-100'
                )}
              >
                <Icon className="h-3 w-3 shrink-0 text-[#FFD166]" />
                <span>{resolvedPillLabel}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
