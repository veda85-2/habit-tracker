import type {
  CompanionOutfitId,
  CompanionProgression,
  PlacedRoomItem,
  RoomConfiguration,
  RoomItemCategory,
  RoomLightingMode,
  VirtualPetPreferences,
} from '../types';
import { createEmptySkillXpMap } from './progressionEngine';
import {
  DEFAULT_CHARACTER_APPEARANCE,
  WARDROBE_OUTFITS,
} from './shopCatalog';

export interface RoomCatalogItem {
  id: string;
  name: string;
  category: RoomItemCategory;
  description: string;
  defaultPos: { xPct: number; yPct: number };
  starterUnlocked?: boolean;
  unlockHint: string;
  interactiveRoute?: '/focus' | '/journal' | '/journey' | 'toggle-lamp' | 'achievements';
}

export interface CompanionOutfitDef {
  id: CompanionOutfitId;
  name: string;
  primaryHex: string;
  secondaryHex: string;
  trimHex: string;
  unlockLevel: number;
  unlockHint: string;
}

export const COMPANION_OUTFIT_CATALOG: CompanionOutfitDef[] = [
  ...WARDROBE_OUTFITS.map((w) => ({
    id: w.id,
    name: w.name,
    primaryHex: w.primaryHex,
    secondaryHex: w.secondaryHex,
    trimHex: w.trimHex,
    unlockLevel: 1,
    unlockHint: w.unlockPriceCoins === 0 ? 'Starter outfit' : `Bloom Shop (${w.unlockPriceCoins} coins)`,
  })),
  {
    id: 'lavender-hoodie',
    name: 'Oversized Violet Hoodie',
    primaryHex: '#762BEE',
    secondaryHex: '#4E17A8',
    trimHex: '#E8D9FF',
    unlockLevel: 1,
    unlockHint: 'Starter outfit',
  },
  {
    id: 'starlight-cardigan',
    name: 'Coral Study Cardigan',
    primaryHex: '#FF686B',
    secondaryHex: '#6F347E',
    trimHex: '#FFF1E6',
    unlockLevel: 2,
    unlockHint: 'Reaches Level 2 or Shop (60 coins)',
  },
  {
    id: 'neon-cyber-jacket',
    name: 'Casual College Outfit',
    primaryHex: '#4C338A',
    secondaryHex: '#2C1B59',
    trimHex: '#F7E7CE',
    unlockLevel: 4,
    unlockHint: 'Reaches Level 4',
  },
  {
    id: 'winter-hearth-scarf',
    name: 'Winter Sweater',
    primaryHex: '#ECE2FA',
    secondaryHex: '#9D77D8',
    trimHex: '#FF8E88',
    unlockLevel: 6,
    unlockHint: 'Reaches Level 6',
  },
];

export const ROOM_ITEM_CATALOG: RoomCatalogItem[] = [
  {
    id: 'item-bookshelf',
    name: 'Classic Oak Bookshelf',
    category: 'furniture',
    description: 'Tall wooden shelf holding study notebooks.',
    defaultPos: { xPct: 16, yPct: 40 },
    starterUnlocked: true,
    unlockHint: 'Starter study room item',
  },
  {
    id: 'item-desk',
    name: 'Warm Studio Desk',
    category: 'furniture',
    description: 'Wide wooden desk overlooking your window.',
    defaultPos: { xPct: 50, yPct: 79 },
    starterUnlocked: true,
    unlockHint: 'Starter study room item',
  },
  {
    id: 'item-chair',
    name: 'Plush Lounge Chair',
    category: 'furniture',
    description: 'Comfortable study chair behind your desk.',
    defaultPos: { xPct: 50, yPct: 64 },
    starterUnlocked: true,
    unlockHint: 'Starter study room item',
  },
  {
    id: 'item-laptop',
    name: 'Compact Study Laptop',
    category: 'desk-tech',
    description: 'Tap to jump directly into Focus Mode.',
    defaultPos: { xPct: 48, yPct: 63 },
    starterUnlocked: true,
    unlockHint: 'Starter study room item',
    interactiveRoute: '/focus',
  },
  {
    id: 'item-lamp',
    name: 'Amber Glow Lamp',
    category: 'lighting',
    description: 'Tap to toggle warm studio lighting.',
    defaultPos: { xPct: 24, yPct: 58 },
    starterUnlocked: true,
    unlockHint: 'Starter study room item',
    interactiveRoute: 'toggle-lamp',
  },
  {
    id: 'item-diary',
    name: 'Everyday Notebook',
    category: 'decor',
    description: 'Tap to open your personal Journal.',
    defaultPos: { xPct: 71, yPct: 69 },
    starterUnlocked: true,
    unlockHint: 'Starter study room item',
    interactiveRoute: '/journal',
  },
  {
    id: 'item-mech-keyboard',
    name: 'Mechanical Keyboard',
    category: 'desk-tech',
    description: 'Tactile lavender keycaps for deep coding flow.',
    defaultPos: { xPct: 48, yPct: 73 },
    unlockHint: 'Complete 10 Coding & DSA sessions/check-ins',
  },
  {
    id: 'item-dual-monitors',
    name: 'Dual-Monitor Battlestation',
    category: 'desk-tech',
    description: 'Ultrawide studio display upgrade for complex engineering.',
    defaultPos: { xPct: 48, yPct: 58 },
    unlockHint: 'Complete 50 coding check-ins & sessions',
    interactiveRoute: '/focus',
  },
  {
    id: 'item-workbench',
    name: 'Electronics Workbench',
    category: 'furniture',
    description: 'Soldering mat, multimeter & glowing oscilloscope.',
    defaultPos: { xPct: 83, yPct: 68 },
    unlockHint: 'Complete an Engineering / Academics project milestone or goal',
  },
  {
    id: 'item-bookshelf-decor',
    name: 'Botanical Shelf Collection',
    category: 'decor',
    description: 'Trailing vines, ceramics & annotated volumes.',
    defaultPos: { xPct: 16, yPct: 28 },
    unlockHint: 'Complete an Academics goal or milestone',
  },
  {
    id: 'item-yoga-mat',
    name: 'Violet Yoga Mat',
    category: 'furniture',
    description: 'Rolled lavender mat for stretching between study sprints.',
    defaultPos: { xPct: 17, yPct: 84 },
    unlockHint: 'Log 7 days of Health & Fitness habits',
  },
  {
    id: 'item-trophy',
    name: 'Starlight Award Trophy',
    category: 'decor',
    description: 'Keepsake emblem honoring real career or academic progress.',
    defaultPos: { xPct: 82, yPct: 44 },
    unlockHint: 'Complete a Business/Career milestone or goal',
    interactiveRoute: 'achievements',
  },
  {
    id: 'item-gilded-diary',
    name: 'Keepsake Gilded Diary',
    category: 'decor',
    description: 'Embossed velvet diary honoring 30 pages of reflection.',
    defaultPos: { xPct: 72, yPct: 74 },
    unlockHint: 'Record 30 journal entries',
    interactiveRoute: '/journal',
  },
  {
    id: 'item-starlight-halo',
    name: 'Observatory Fairy Lights',
    category: 'lighting',
    description: 'Warm draped starlight garland honoring 100 focus hours.',
    defaultPos: { xPct: 50, yPct: 16 },
    unlockHint: 'Accumulate 100 total focus hours',
  },
];

export const DEFAULT_ROOM_LAYOUT: PlacedRoomItem[] = [
  { itemId: 'item-bookshelf', xPct: 16, yPct: 40 },
  { itemId: 'item-desk', xPct: 50, yPct: 79 },
  { itemId: 'item-chair', xPct: 50, yPct: 64 },
  { itemId: 'item-laptop', xPct: 48, yPct: 63 },
  { itemId: 'item-lamp', xPct: 24, yPct: 58 },
  { itemId: 'item-diary', xPct: 71, yPct: 69 },
];

export const DEFAULT_PET_PREFERENCES: VirtualPetPreferences = {
  enabled: true,
  species: 'cat',
  name: 'Mochi',
  coat: 'lavender',
  accessory: 'pet-acc-coral-bell',
  collarColor: '#FF686B',
};

export const DEFAULT_ROOM_CONFIG: RoomConfiguration = {
  items: [],
  activeThemeId: 'default',
  updatedAt: null,
};

export function createDefaultCompanionProgression(): CompanionProgression {
  const starterIds = ROOM_ITEM_CATALOG.filter((i) => i.starterUnlocked).map((i) => i.id);
  return {
    totalXp: 0,
    level: 1,
    currentOutfitId: 'purple-oversized-hoodie',
    currentActivity: 'idle',
    appearance: {
      ...DEFAULT_CHARACTER_APPEARANCE,
      accessoryIds: [...DEFAULT_CHARACTER_APPEARANCE.accessoryIds],
    },
    unlockedItemIds: [
      ...starterIds,
      'purple-oversized-hoodie',
      'lavender-hoodie',
      'short-bob',
      'hairpins',
      'pet-acc-coral-bell',
    ],
    unlockedAchievementKeys: [],
    skillXp: createEmptySkillXpMap(),
    roomLayout: [...DEFAULT_ROOM_LAYOUT],
    roomConfig: {
      ...DEFAULT_ROOM_CONFIG,
      items: [],
    },
    roomLighting: 'auto' as RoomLightingMode,
    pet: { ...DEFAULT_PET_PREFERENCES },
  };
}
