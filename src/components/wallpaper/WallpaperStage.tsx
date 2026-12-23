import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import {
  getWallpaperById,
  resolveEffectiveWallpaperId,
} from '../../services/wallpaperCatalog';
import type { WallpaperAnimationIntensity, WallpaperPreferences } from '../../types';
import { cn } from '../../utils/cn';

interface WallpaperStageProps {
  preferences: WallpaperPreferences;
  context?: 'home' | 'focus' | 'preview';
  previewWallpaperId?: WallpaperPreferences['activeWallpaperId'];
  customUrlOverride?: string;
  children?: ReactNode;
  className?: string;
}

const RAIN_DROPS = [
  { left: '6%', delay: '0s', duration: '1.15s', height: '42px' },
  { left: '14%', delay: '0.35s', duration: '0.95s', height: '32px' },
  { left: '22%', delay: '0.7s', duration: '1.25s', height: '48px' },
  { left: '31%', delay: '0.15s', duration: '1.05s', height: '36px' },
  { left: '41%', delay: '0.55s', duration: '1.1s', height: '44px' },
  { left: '52%', delay: '0.25s', duration: '0.92s', height: '38px' },
  { left: '63%', delay: '0.62s', duration: '1.2s', height: '46px' },
  { left: '74%', delay: '0.08s', duration: '1.08s', height: '34px' },
  { left: '84%', delay: '0.45s', duration: '0.98s', height: '40px' },
  { left: '92%', delay: '0.78s', duration: '1.18s', height: '36px' },
];

const SNOW_FLAKES = [
  { left: '8%', delay: '0s', duration: '7.2s', size: '5px' },
  { left: '18%', delay: '1.4s', duration: '8.5s', size: '4px' },
  { left: '29%', delay: '2.8s', duration: '6.8s', size: '6px' },
  { left: '40%', delay: '0.7s', duration: '9.1s', size: '4px' },
  { left: '51%', delay: '3.2s', duration: '7.6s', size: '5px' },
  { left: '62%', delay: '1.9s', duration: '8.2s', size: '4px' },
  { left: '73%', delay: '4.1s', duration: '6.9s', size: '6px' },
  { left: '83%', delay: '0.9s', duration: '7.9s', size: '5px' },
  { left: '91%', delay: '2.3s', duration: '8.6s', size: '4px' },
];

const STAR_NODES = [
  { top: '12%', left: '16%', delay: '0s', size: '3px' },
  { top: '18%', left: '34%', delay: '1.1s', size: '4px' },
  { top: '9%', left: '58%', delay: '0.4s', size: '3px' },
  { top: '24%', left: '72%', delay: '1.8s', size: '4px' },
  { top: '15%', left: '86%', delay: '0.7s', size: '3px' },
  { top: '31%', left: '45%', delay: '2.2s', size: '3px' },
  { top: '27%', left: '22%', delay: '1.5s', size: '3px' },
];

const SUN_PARTICLES = [
  { bottom: '22%', left: '18%', delay: '0s', size: '6px' },
  { bottom: '36%', left: '34%', delay: '1.2s', size: '5px' },
  { bottom: '28%', left: '58%', delay: '0.6s', size: '7px' },
  { bottom: '42%', left: '72%', delay: '2.1s', size: '5px' },
  { bottom: '18%', left: '82%', delay: '1.5s', size: '6px' },
];

function getOpacityMultiplier(intensity: WallpaperAnimationIntensity): number {
  if (intensity === 'off') return 0;
  return intensity === 'vivid' ? 1 : 0.62;
}

export function WallpaperStage({
  preferences,
  context = 'home',
  previewWallpaperId,
  customUrlOverride,
  children,
  className,
}: WallpaperStageProps) {
  const osReducedMotion = usePrefersReducedMotion();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imageErrorUrl, setImageErrorUrl] = useState<string | null>(null);

  const effectiveId =
    context === 'preview' && previewWallpaperId
      ? previewWallpaperId
      : resolveEffectiveWallpaperId(preferences, context === 'focus' ? 'focus' : 'home');

  const preset = getWallpaperById(effectiveId);
  const customUrl = customUrlOverride ?? preferences.customWallpaperUrl;
  const fallbackUrl = preset?.imageUrl ?? '/wallpapers/sunset-dreams.jpg';
  const targetUrl =
    effectiveId === 'custom' && customUrl ? customUrl : fallbackUrl;
  const activeUrl = imageErrorUrl === targetUrl ? fallbackUrl : targetUrl;

  useEffect(() => {
    setImageErrorUrl(null);
  }, [targetUrl]);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0 && targetUrl !== fallbackUrl) {
      setImageErrorUrl(targetUrl);
    }
  }, [targetUrl, fallbackUrl]);

  const animationsOn =
    preferences.motionEnabled &&
    !preferences.lowPowerMode &&
    preferences.animationIntensity !== 'off' &&
    !osReducedMotion;

  const intensityMultiplier = getOpacityMultiplier(preferences.animationIntensity);
  const atmosphericEffect = preset?.atmosphericEffect ?? 'sunset';

  const safeBrightness = Number.isFinite(preferences.brightness)
    ? Math.max(0.35, Math.min(1.35, preferences.brightness))
    : 0.94;
  const safeBlur = Number.isFinite(preferences.blur)
    ? Math.max(0, Math.min(20, preferences.blur))
    : 0;

  const scrimGradient =
    preset?.scrimGradient ??
    'linear-gradient(125deg, rgba(22,13,48,0.58) 0%, rgba(33,20,65,0.38) 55%, rgba(22,13,48,0.22) 100%)';

  const hasExplicitPosition =
    typeof className === 'string' && /\b(absolute|fixed|sticky|relative)\b/.test(className);

  return (
    <div
      className={cn(
        !hasExplicitPosition && 'relative',
        'overflow-hidden bg-[#160D30]',
        className
      )}
    >
      {/* Guaranteed Immediate Illustrated Backdrop Layer + Eager Img */}
      <div
        aria-hidden="true"
        style={{
          backgroundImage: `url("${activeUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          filter: `brightness(${safeBrightness}) blur(${safeBlur}px)`,
        }}
        className="absolute inset-0 scale-[1.03] select-none pointer-events-none"
      />
      <img
        ref={imgRef}
        src={activeUrl}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        onError={() => {
          if (imageErrorUrl !== targetUrl) {
            setImageErrorUrl(targetUrl);
          }
        }}
        style={{
          filter: `brightness(${safeBrightness}) blur(${safeBlur}px)`,
        }}
        className="absolute inset-0 h-full w-full object-cover object-center opacity-100 select-none pointer-events-none scale-[1.03]"
      />

      {/* Contrast Protection Scrim for Crisp Typography Over Art */}
      <div
        aria-hidden="true"
        style={{ background: scrimGradient }}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Theme-Matched Atmospheric Animations (Paused automatically in background tabs or Low-Power mode) */}
      {animationsOn && (
        <div
          aria-hidden="true"
          style={{ opacity: intensityMultiplier }}
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
          {atmosphericEffect === 'sunset' && (
            <>
              <div
                className="wallpaper-anim absolute -top-8 left-[8%] h-36 w-[55%] rounded-full bg-[#FFE2C6]/25 blur-3xl"
                style={{ animation: 'bloomDriftCloud 18s ease-in-out infinite' }}
              />
              <div
                className="wallpaper-anim absolute top-6 right-[10%] h-28 w-[42%] rounded-full bg-[#E8D9FF]/20 blur-3xl"
                style={{ animation: 'bloomDriftCloud 24s ease-in-out infinite reverse' }}
              />
              {SUN_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  className="wallpaper-anim absolute rounded-full bg-[#FFD7BA] blur-[0.5px]"
                  style={{
                    bottom: p.bottom,
                    left: p.left,
                    width: p.size,
                    height: p.size,
                    animation: `bloomFloatParticle 5.5s ease-in-out ${p.delay} infinite`,
                  }}
                />
              ))}
            </>
          )}

          {atmosphericEffect === 'rain' && (
            <>
              {RAIN_DROPS.map((drop, idx) => (
                <span
                  key={idx}
                  className="wallpaper-anim absolute -top-12 w-[1.5px] rounded-full bg-gradient-to-b from-transparent via-[#E8D9FF]/80 to-[#FF686B]/55"
                  style={{
                    left: drop.left,
                    height: drop.height,
                    animation: `bloomRainFall ${drop.duration} linear ${drop.delay} infinite`,
                  }}
                />
              ))}
              <div
                className="wallpaper-anim absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#762BEE]/20 via-[#FF686B]/10 to-transparent"
              />
            </>
          )}

          {atmosphericEffect === 'galaxy' && (
            <>
              {STAR_NODES.map((star, idx) => (
                <span
                  key={idx}
                  className="wallpaper-anim absolute rounded-full bg-[#FFF9FC] shadow-[0_0_8px_#E8D9FF]"
                  style={{
                    top: star.top,
                    left: star.left,
                    width: star.size,
                    height: star.size,
                    animation: `bloomTwinkle 3.4s ease-in-out ${star.delay} infinite`,
                  }}
                />
              ))}
              <span
                className="wallpaper-anim absolute top-[14%] right-[22%] h-[2px] w-24 rounded-full bg-gradient-to-r from-[#FFF9FC] via-[#E8D9FF] to-transparent"
                style={{ animation: 'bloomShootingStar 9.5s ease-out 1.5s infinite' }}
              />
            </>
          )}

          {atmosphericEffect === 'winter' && (
            <>
              {SNOW_FLAKES.map((flake, idx) => (
                <span
                  key={idx}
                  className="wallpaper-anim absolute -top-6 rounded-full bg-[#FFF9FC]/90 blur-[0.3px]"
                  style={{
                    left: flake.left,
                    width: flake.size,
                    height: flake.size,
                    animation: `bloomSnowFall ${flake.duration} linear ${flake.delay} infinite`,
                  }}
                />
              ))}
              {/* Subtle fireplace warmth bottom-left + gentle steam glow bottom-right */}
              <div
                className="wallpaper-anim absolute bottom-0 left-[4%] h-40 w-44 rounded-full bg-[#FF8A47]/28 blur-3xl"
                style={{ animation: 'bloomFireplaceGlow 3.6s ease-in-out infinite' }}
              />
              <span
                className="wallpaper-anim absolute bottom-[22%] right-[29%] h-8 w-3 rounded-full bg-[#FFF9FC]/40 blur-sm"
                style={{ animation: 'bloomSteamRise 4.2s ease-out infinite' }}
              />
            </>
          )}
        </div>
      )}

      {/* Foreground Content */}
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}

export const WallpaperScene = WallpaperStage;
