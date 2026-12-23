import type { RoomLightingMode } from '../types';

export type RoomTimePhase = 'morning' | 'afternoon' | 'evening' | 'night';

export interface RoomAtmosphereProfile {
  phase: RoomTimePhase;
  label: string;
  sceneFilter: string;
  windowBrightness: number;
  ambientTintGradient: string;
  sunbeamOpacity: number;
  lampGlowOpacity: number;
  workbenchGlowOpacity: number;
  fairyLightOpacity: number;
  recommendedLampOn: boolean;
}

export function resolveRoomTimePhase(
  mode: RoomLightingMode,
  now: Date = new Date()
): RoomTimePhase {
  if (mode === 'day') return 'afternoon';
  if (mode === 'night') return 'night';

  const hour = now.getHours();
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

export function getRoomAtmosphereProfile(
  mode: RoomLightingMode,
  lampOn: boolean,
  now: Date = new Date()
): RoomAtmosphereProfile {
  const phase = resolveRoomTimePhase(mode, now);

  switch (phase) {
    case 'morning':
      return {
        phase,
        label: 'Morning · Warm light',
        sceneFilter: 'brightness(1.04) saturate(1.04)',
        windowBrightness: 1.06,
        ambientTintGradient:
          'linear-gradient(135deg, rgba(255, 240, 212, 0.14) 0%, rgba(255, 216, 178, 0.08) 55%, rgba(255, 255, 255, 0) 100%)',
        sunbeamOpacity: 0.72,
        lampGlowOpacity: lampOn ? 0.48 : 0,
        workbenchGlowOpacity: lampOn ? 0.35 : 0.15,
        fairyLightOpacity: lampOn ? 0.55 : 0.15,
        recommendedLampOn: false,
      };

    case 'afternoon':
      return {
        phase,
        label: 'Afternoon · Natural daylight',
        sceneFilter: 'brightness(1.0) saturate(0.98)',
        windowBrightness: 1.0,
        ambientTintGradient:
          'linear-gradient(180deg, rgba(238, 245, 255, 0.08) 0%, rgba(255, 244, 232, 0.04) 100%)',
        sunbeamOpacity: 0.45,
        lampGlowOpacity: lampOn ? 0.52 : 0,
        workbenchGlowOpacity: lampOn ? 0.4 : 0.15,
        fairyLightOpacity: lampOn ? 0.5 : 0.1,
        recommendedLampOn: false,
      };

    case 'evening':
      return {
        phase,
        label: 'Evening · Golden sunset',
        sceneFilter: 'brightness(0.95) saturate(1.08)',
        windowBrightness: 0.96,
        ambientTintGradient:
          'linear-gradient(125deg, rgba(255, 132, 114, 0.16) 0%, rgba(118, 43, 238, 0.12) 60%, rgba(33, 20, 65, 0.18) 100%)',
        sunbeamOpacity: 0.88,
        lampGlowOpacity: lampOn ? 0.78 : 0,
        workbenchGlowOpacity: lampOn ? 0.65 : 0.25,
        fairyLightOpacity: lampOn ? 0.85 : 0.2,
        recommendedLampOn: true,
      };

    case 'night':
    default:
      return {
        phase: 'night',
        label: lampOn ? 'Night · Warm lamp glow' : 'Night · Quiet moonlight',
        sceneFilter: lampOn
          ? 'brightness(0.76) contrast(1.05) saturate(0.96)'
          : 'brightness(0.62) contrast(1.08) saturate(0.88)',
        windowBrightness: 0.88,
        ambientTintGradient: lampOn
          ? 'radial-gradient(circle at 71% 45%, rgba(255, 198, 115, 0.20) 0%, rgba(22, 13, 48, 0.46) 52%, rgba(14, 8, 34, 0.58) 100%)'
          : 'linear-gradient(180deg, rgba(16, 10, 40, 0.46) 0%, rgba(22, 13, 48, 0.62) 100%)',
        sunbeamOpacity: 0.08,
        lampGlowOpacity: lampOn ? 0.98 : 0,
        workbenchGlowOpacity: lampOn ? 0.9 : 0.35,
        fairyLightOpacity: lampOn ? 0.95 : 0.2,
        recommendedLampOn: true,
      };
  }
}
