import type { WallpaperPreferences, WallpaperThemeId } from '../types';

export interface WallpaperDefinition {
  id: Exclude<WallpaperThemeId, 'custom'>;
  name: string;
  subtitle: string;
  moodTags: string[];
  imageUrl: string;
  accentHex: string;
  scrimGradient: string;
  atmosphericEffect: 'sunset' | 'rain' | 'galaxy' | 'winter';
}

export const WALLPAPER_CATALOG: WallpaperDefinition[] = [
  {
    id: 'sunset-dreams',
    name: 'Sunset Dreams',
    subtitle: 'Golden hour skyline, drifting clouds & wisteria study desk',
    moodTags: ['Warm sunset', 'Drifting clouds', 'Floating light'],
    imageUrl: '/wallpapers/sunset-dreams.jpg',
    accentHex: '#FF686B',
    scrimGradient:
      'linear-gradient(125deg, rgba(22,13,48,0.62) 0%, rgba(33,20,65,0.42) 48%, rgba(22,13,48,0.22) 100%)',
    atmosphericEffect: 'sunset',
  },
  {
    id: 'rainy-tokyo',
    name: 'Rainy Tokyo',
    subtitle: 'Nighttime neon skyline with falling rain against the window',
    moodTags: ['City rain', 'Neon glow', 'Deep focus'],
    imageUrl: '/wallpapers/rainy-tokyo.jpg',
    accentHex: '#762BEE',
    scrimGradient:
      'linear-gradient(125deg, rgba(16,12,38,0.72) 0%, rgba(28,22,64,0.46) 52%, rgba(16,12,38,0.28) 100%)',
    atmosphericEffect: 'rain',
  },
  {
    id: 'midnight-galaxy',
    name: 'Midnight Galaxy',
    subtitle: 'Observatory window beneath the violet Milky Way & shooting stars',
    moodTags: ['Twinkling stars', 'Shooting stars', 'Moonlight'],
    imageUrl: '/wallpapers/midnight-galaxy.jpg',
    accentHex: '#A78BFA',
    scrimGradient:
      'linear-gradient(125deg, rgba(18,10,42,0.68) 0%, rgba(33,20,65,0.42) 52%, rgba(22,13,48,0.25) 100%)',
    atmosphericEffect: 'galaxy',
  },
  {
    id: 'winter-cabin',
    name: 'Winter Cabin',
    subtitle: 'Cozy hearth fireplace, snow-covered mountains & steaming coffee',
    moodTags: ['Falling snow', 'Fireplace glow', 'Warm steam'],
    imageUrl: '/wallpapers/winter-cabin.jpg',
    accentHex: '#FFB067',
    scrimGradient:
      'linear-gradient(125deg, rgba(24,14,44,0.66) 0%, rgba(38,22,52,0.42) 52%, rgba(22,13,48,0.26) 100%)',
    atmosphericEffect: 'winter',
  },
];

export const DEFAULT_WALLPAPER_PREFERENCES: WallpaperPreferences = {
  activeWallpaperId: 'sunset-dreams',
  focusWallpaperId: 'same',
  brightness: 0.94,
  blur: 0,
  animationIntensity: 'subtle',
  motionEnabled: true,
  autoRotate: 'off',
  lowPowerMode: false,
};

export function getWallpaperById(id: WallpaperThemeId): WallpaperDefinition | null {
  if (id === 'custom') return null;
  return WALLPAPER_CATALOG.find((w) => w.id === id) ?? WALLPAPER_CATALOG[0]!;
}

/**
 * Resolves the effective wallpaper ID for either normal Home/Shell or Focus mode,
 * honoring auto-rotation (`hourly` or `daily`) cleanly when not pinned to custom upload.
 */
export function resolveEffectiveWallpaperId(
  prefs: WallpaperPreferences,
  context: 'home' | 'focus',
  now: Date = new Date()
): WallpaperThemeId {
  const configured =
    context === 'focus' && prefs.focusWallpaperId !== 'same'
      ? prefs.focusWallpaperId
      : prefs.activeWallpaperId;

  if (configured === 'custom') {
    return prefs.customWallpaperUrl ? 'custom' : 'sunset-dreams';
  }

  if (prefs.autoRotate === 'off' || (context === 'focus' && prefs.focusWallpaperId !== 'same')) {
    return configured;
  }

  const baseIdx = WALLPAPER_CATALOG.findIndex((w) => w.id === configured);
  const startIdx = baseIdx >= 0 ? baseIdx : 0;

  if (prefs.autoRotate === 'hourly') {
    const slot = (startIdx + now.getHours()) % WALLPAPER_CATALOG.length;
    return WALLPAPER_CATALOG[slot]!.id;
  }

  // Rotate using the user's local calendar day so midnight transitions match their timezone
  const localDayIndex = Math.floor(
    (now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000
  );
  const slot = (startIdx + Math.max(0, localDayIndex)) % WALLPAPER_CATALOG.length;
  return WALLPAPER_CATALOG[slot]!.id;
}

const CUSTOM_WALLPAPER_PREFIX = 'bloom_custom_wallpaper_v1_';

export function loadLocalCustomWallpaper(userId: string): {
  name?: string;
  url?: string;
} {
  try {
    const raw = window.localStorage.getItem(`${CUSTOM_WALLPAPER_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { name?: string; url?: string };
    return {
      name: typeof parsed.name === 'string' ? parsed.name : undefined,
      url: typeof parsed.url === 'string' ? parsed.url : undefined,
    };
  } catch {
    return {};
  }
}

export function saveLocalCustomWallpaper(
  userId: string,
  name: string | undefined,
  url: string | undefined
): void {
  try {
    if (!url) {
      window.localStorage.removeItem(`${CUSTOM_WALLPAPER_PREFIX}${userId}`);
      return;
    }
    window.localStorage.setItem(
      `${CUSTOM_WALLPAPER_PREFIX}${userId}`,
      JSON.stringify({ name: name ?? 'Custom scene', url })
    );
  } catch {
    // Storage quota exceeded — ignore gracefully; caller handles user feedback if needed
  }
}

/**
 * Resizes user-uploaded custom images client-side to max 1600px width JPEG so
 * custom wallpapers render crisply while fitting within browser storage limits.
 */
export async function compressCustomWallpaperFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to read image file.'));
      el.src = objectUrl;
    });

    const maxWidth = 1600;
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing unavailable in this browser.');

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    return canvas.toDataURL('image/jpeg', 0.84);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
