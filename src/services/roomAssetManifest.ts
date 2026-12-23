import type { CompanionOutfitId, CompanionState, PetSpeciesId, WallpaperThemeId } from '../types';
import { normalizeOutfitId } from './shopCatalog';

export type MiraPoseId =
  | 'sitting-desk'
  | 'studying'
  | 'typing'
  | 'reading'
  | 'relaxing'
  | 'standing'
  | 'celebrating';

export type RoomHotspotId =
  | 'laptop'
  | 'diary'
  | 'bookshelf'
  | 'window'
  | 'lamp'
  | 'workbench'
  | 'bed';

export interface RoomAssetMissingEntry {
  assetPath: string;
  category: 'character' | 'outfit' | 'hairstyle' | 'accessory' | 'pet' | 'furniture' | 'effect';
  recommendedDimensions: string;
  description: string;
}

export const ROOM_BASE_ASSETS = {
  shellUrl: '/assets/room/study-bedroom-shell.webp',
  width: 1600,
  height: 900,
} as const;

export const ROOM_SCENERY_URLS: Record<Exclude<WallpaperThemeId, 'custom'>, string> = {
  'sunset-dreams': '/assets/scenery/sunset-dreams.webp',
  'rainy-tokyo': '/assets/scenery/rainy-tokyo.webp',
  'midnight-galaxy': '/assets/scenery/midnight-galaxy.webp',
  'winter-cabin': '/assets/scenery/winter-cabin.webp',
};

export const ROOM_EFFECT_ASSETS = {
  moonLampGlow: '/assets/effects/moon-lamp-glow.png',
  sunlightVeil: '/assets/effects/sunlight-veil.png',
} as const;

export const ROOM_PET_ASSETS = {
  sleeping: '/assets/pets/mochi-sleeping.png',
  sitting: '/assets/pets/mochi-sitting.png',
} as const;

export const ROOM_PET_SPECIES_ASSETS: Record<
  PetSpeciesId,
  { sitting: string; sleeping?: string }
> = {
  cat: {
    sitting: '/assets/pets/mochi-sitting.png',
    sleeping: '/assets/pets/mochi-sleeping.png',
  },
  puppy: {
    sitting: '/assets/pets/puppy-sitting.png',
  },
  bunny: {
    sitting: '/assets/pets/bunny-sitting.png',
  },
  hamster: {
    sitting: '/assets/pets/hamster-sitting.png',
  },
};

export const ROOM_FURNITURE_THUMBS: Record<string, string> = {
  'item-bed': '/assets/furniture/bed.webp',
  'item-bookshelf': '/assets/furniture/bookshelf.webp',
  'item-bookshelf-decor': '/assets/furniture/bookshelf.webp',
  'furniture-bookshelf-upgrade': '/assets/furniture/bookshelf.webp',
  'item-plants': '/assets/furniture/plants.webp',
  'decor-indoor-plant': '/assets/decor/indoor-plant.png',
  'item-succulent': '/assets/furniture/plants.webp',
  'item-curtains': '/assets/furniture/curtains-wisteria.webp',
  'item-desk': '/assets/furniture/desk.webp',
  'item-chair': '/assets/decor/gaming-chair.png',
  'furniture-gaming-chair': '/assets/decor/gaming-chair.png',
  'item-laptop': '/assets/furniture/laptop.webp',
  'item-mech-keyboard': '/assets/furniture/laptop.webp',
  'item-dual-monitors': '/assets/furniture/workbench.webp',
  'item-diary': '/assets/furniture/diary.webp',
  'item-gilded-diary': '/assets/furniture/diary.webp',
  'decor-sakura-mug': '/assets/furniture/diary.webp',
  'item-lamp': '/assets/furniture/moon-lamp.webp',
  'lighting-moon-lamp': '/assets/furniture/moon-lamp.webp',
  'item-workbench': '/assets/furniture/workbench.webp',
  'furniture-workbench-upgrade': '/assets/furniture/workbench.webp',
  'item-starlight-halo': '/assets/furniture/curtains-wisteria.webp',
  'item-fairy-lights': '/assets/furniture/curtains-wisteria.webp',
  'item-yoga-mat': '/assets/furniture/bed.webp',
  'item-trophy': '/assets/furniture/bookshelf.webp',
  'decor-telescope': '/assets/decor/telescope.png',
  'purple-oversized-hoodie': '/assets/characters/mira/standing.png',
  'coral-cardigan': '/assets/characters/mira/standing-coral-cardigan.png',
};

export function resolveMiraSpriteForOutfit(
  pose: MiraPoseId,
  outfitId: CompanionOutfitId
): { imageUrl: string; usesDedicatedOutfitSprite: boolean } {
  const canonical = normalizeOutfitId(outfitId);
  if (canonical === 'coral-cardigan') {
    if (pose === 'standing' || pose === 'celebrating') {
      return {
        imageUrl: '/assets/characters/mira/standing-coral-cardigan.png',
        usesDedicatedOutfitSprite: true,
      };
    }
    if (pose === 'sitting-desk' || pose === 'studying' || pose === 'typing') {
      return {
        imageUrl: '/assets/characters/mira/sitting-coral-cardigan.png',
        usesDedicatedOutfitSprite: true,
      };
    }
  }
  const spec = MIRA_POSE_SPECS[pose] ?? MIRA_POSE_SPECS['sitting-desk'];
  return {
    imageUrl: spec.imageUrl,
    usesDedicatedOutfitSprite: canonical === 'purple-oversized-hoodie',
  };
}

export interface MiraPoseAssetSpec {
  poseId: MiraPoseId;
  label: string;
  imageUrl: string;
  /** True when the asset is a unique bespoke pose sprite rather than a shared pose mapping. */
  isDedicatedSprite: boolean;
  /** Normalized stage coordinates inside the 16:9 bedroom scene canvas. */
  anchor: {
    leftPct: number;
    topPct: number;
    widthPct: number;
    shadowOffsetBottomPct: number;
    shadowWidthPct: number;
  };
}

export const MIRA_POSE_SPECS: Record<MiraPoseId, MiraPoseAssetSpec> = {
  'sitting-desk': {
    poseId: 'sitting-desk',
    label: 'Sitting at Desk',
    imageUrl: '/assets/characters/mira/sitting-desk.png',
    isDedicatedSprite: true,
    anchor: {
      leftPct: 57.5,
      topPct: 28.0,
      widthPct: 20.5,
      shadowOffsetBottomPct: 4,
      shadowWidthPct: 68,
    },
  },
  studying: {
    poseId: 'studying',
    label: 'Studying',
    imageUrl: '/assets/characters/mira/sitting-desk.png',
    isDedicatedSprite: false,
    anchor: {
      leftPct: 57.0,
      topPct: 27.6,
      widthPct: 20.5,
      shadowOffsetBottomPct: 4,
      shadowWidthPct: 68,
    },
  },
  typing: {
    poseId: 'typing',
    label: 'Typing',
    imageUrl: '/assets/characters/mira/sitting-desk.png',
    isDedicatedSprite: false,
    anchor: {
      leftPct: 53.8,
      topPct: 28.0,
      widthPct: 20.2,
      shadowOffsetBottomPct: 4,
      shadowWidthPct: 68,
    },
  },
  reading: {
    poseId: 'reading',
    label: 'Reading',
    imageUrl: '/assets/characters/mira/reading.png',
    isDedicatedSprite: true,
    anchor: {
      leftPct: 14.5,
      topPct: 37.5,
      widthPct: 19.2,
      shadowOffsetBottomPct: 3,
      shadowWidthPct: 72,
    },
  },
  relaxing: {
    poseId: 'relaxing',
    label: 'Relaxing',
    imageUrl: '/assets/characters/mira/reading.png',
    isDedicatedSprite: false,
    anchor: {
      leftPct: 14.0,
      topPct: 37.8,
      widthPct: 19.2,
      shadowOffsetBottomPct: 3,
      shadowWidthPct: 72,
    },
  },
  standing: {
    poseId: 'standing',
    label: 'Standing',
    imageUrl: '/assets/characters/mira/standing.png',
    isDedicatedSprite: true,
    anchor: {
      leftPct: 44.5,
      topPct: 26.5,
      widthPct: 13.2,
      shadowOffsetBottomPct: 1,
      shadowWidthPct: 76,
    },
  },
  celebrating: {
    poseId: 'celebrating',
    label: 'Celebrating',
    imageUrl: '/assets/characters/mira/celebrating.png',
    isDedicatedSprite: true,
    anchor: {
      leftPct: 44.0,
      topPct: 25.0,
      widthPct: 14.5,
      shadowOffsetBottomPct: 1,
      shadowWidthPct: 76,
    },
  },
};

export function resolveMiraPoseFromCompanionState(
  state: CompanionState
): MiraPoseId {
  switch (state) {
    case 'coding':
      return 'typing';
    case 'studying':
    case 'writing':
    case 'journaling':
      return 'studying';
    case 'reading':
      return 'reading';
    case 'resting':
    case 'sleeping':
    case 'sleepy':
    case 'listening':
      return 'relaxing';
    case 'celebrating':
    case 'happy-jump':
    case 'flower-celebration':
      return 'celebrating';
    case 'waving':
    case 'encouraging':
    case 'playful':
    case 'stretching':
    case 'playing-with-pet':
      return 'standing';
    case 'idle':
    default:
      return 'sitting-desk';
  }
}

export interface RoomHotspotSpec {
  id: RoomHotspotId;
  title: string;
  actionLabel: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  badgeXPct: number;
  badgeYPct: number;
}

/**
 * Interactive bounding boxes mapped precisely to the 16:9 bedroom architecture shell.
 */
export const ROOM_HOTSPOTS: RoomHotspotSpec[] = [
  {
    id: 'window',
    title: 'Window Scenery',
    actionLabel: 'Change outdoor scene',
    xPct: 30,
    yPct: 3,
    widthPct: 47,
    heightPct: 37,
    badgeXPct: 53.5,
    badgeYPct: 14,
  },
  {
    id: 'bookshelf',
    title: 'Oak Bookshelf',
    actionLabel: 'Learning goals',
    xPct: 6,
    yPct: 4,
    widthPct: 19,
    heightPct: 68,
    badgeXPct: 15.5,
    badgeYPct: 28,
  },
  {
    id: 'bed',
    title: 'Cozy Lavender Bed',
    actionLabel: 'Rest mode',
    xPct: 0.5,
    yPct: 45,
    widthPct: 22.5,
    heightPct: 50,
    badgeXPct: 11,
    badgeYPct: 62,
  },
  {
    id: 'laptop',
    title: 'Study Laptop',
    actionLabel: 'Open Focus Mode',
    xPct: 35.2,
    yPct: 38.5,
    widthPct: 11.8,
    heightPct: 14.5,
    badgeXPct: 41,
    badgeYPct: 42,
  },
  {
    id: 'diary',
    title: 'Daily Diary',
    actionLabel: 'Open Journal',
    xPct: 50.5,
    yPct: 47.2,
    widthPct: 11.2,
    heightPct: 8.5,
    badgeXPct: 56,
    badgeYPct: 50,
  },
  {
    id: 'lamp',
    title: 'Moon Lamp',
    actionLabel: 'Toggle room lighting',
    xPct: 68.0,
    yPct: 37.5,
    widthPct: 7.4,
    heightPct: 12.0,
    badgeXPct: 71.7,
    badgeYPct: 42.5,
  },
  {
    id: 'workbench',
    title: 'Electronics Workbench',
    actionLabel: 'Engineering goals',
    xPct: 79.0,
    yPct: 22,
    widthPct: 20.5,
    heightPct: 63,
    badgeXPct: 91,
    badgeYPct: 43,
  },
];

/**
 * Honest inventory of planned artwork files not yet generated as dedicated separate sprites.
 */
export const MISSING_ROOM_ARTWORK: RoomAssetMissingEntry[] = [
  {
    assetPath: 'public/assets/characters/mira/typing.png',
    category: 'character',
    recommendedDimensions: '600x760 transparent RGBA PNG',
    description: 'Dedicated two-handed laptop typing pose facing the laptop screen (currently shares sitting-desk.png).',
  },
  {
    assetPath: 'public/assets/characters/mira/studying.png',
    category: 'character',
    recommendedDimensions: '600x760 transparent RGBA PNG',
    description: 'Distinct chin-resting focused study variant at the desk (currently shares sitting-desk.png).',
  },
  {
    assetPath: 'public/assets/characters/mira/relaxing.png',
    category: 'character',
    recommendedDimensions: '620x740 transparent RGBA PNG',
    description: 'Lounging against bed pillows without open book for dedicated Rest Mode (currently shares reading.png).',
  },
  {
    assetPath: 'public/assets/room/chair-backrest-foreground.png',
    category: 'furniture',
    recommendedDimensions: '360x420 transparent RGBA PNG',
    description: 'Clean chair backrest/spindles foreground layer so seated poses render naturally tucked behind spindles.',
  },
  {
    assetPath: 'public/assets/outfits/lavender-pajamas/{standing,sitting-desk}.png',
    category: 'outfit',
    recommendedDimensions: '550x1050 transparent RGBA PNG per pose',
    description: 'Dedicated anime pajama character pose variants (currently shows layered preview + indicator badge).',
  },
  {
    assetPath: 'public/assets/outfits/casual-college/{standing,sitting-desk}.png',
    category: 'outfit',
    recommendedDimensions: '550x1050 transparent RGBA PNG per pose',
    description: 'Dedicated college knit vest character pose variants (currently shows layered preview + indicator badge).',
  },
  {
    assetPath: 'public/assets/outfits/formal-internship/{standing,sitting-desk}.png',
    category: 'outfit',
    recommendedDimensions: '550x1050 transparent RGBA PNG per pose',
    description: 'Dedicated plum blazer internship pose variants (currently shows layered preview + indicator badge).',
  },
  {
    assetPath: 'public/assets/outfits/winter-sweater/{standing,sitting-desk}.png',
    category: 'outfit',
    recommendedDimensions: '550x1050 transparent RGBA PNG per pose',
    description: 'Dedicated cable-knit winter sweater pose variants (currently shows layered preview + indicator badge).',
  },
  {
    assetPath: 'public/assets/hairstyles/{ponytail,long-hair,messy-bun,braids}.png',
    category: 'hairstyle',
    recommendedDimensions: '480x520 transparent RGBA PNG aligned to head anchor',
    description: 'Transparent interchangeable hair layer sprites for Standing & 3/4 Seated poses.',
  },
  {
    assetPath: 'public/assets/accessories/{glasses,watches,headbands}.png',
    category: 'accessory',
    recommendedDimensions: '320x320 transparent RGBA PNG',
    description: 'Raster anime line-art accessory overlays (currently rendered via crisp vector overlays).',
  },
  {
    assetPath: 'public/assets/pets/{puppy,bunny,hamster}-sleeping.png & walking sheets',
    category: 'pet',
    recommendedDimensions: '480x420 transparent RGBA PNG',
    description: 'Curled sleeping & mid-stride walking variants for Puppy, Bunny, and Hamster (sitting PNGs are live & verified).',
  },
  {
    assetPath: 'public/assets/effects/weather-spritesheet.png',
    category: 'effect',
    recommendedDimensions: '1024x512 transparent RGBA PNG',
    description: 'Painted raindrop, snowfall, and warm drifting dust-mote overlays.',
  },
];
