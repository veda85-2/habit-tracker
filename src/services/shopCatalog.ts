import type {
  CharacterAppearance,
  CompanionAccessoryId,
  CompanionHairstyleId,
  CompanionOutfitId,
  CompanionPersonalityMode,
  PetAccessoryId,
  PetActivityState,
  PetSpeciesId,
  PlacedRoomItem,
  ShopCatalogItem,
  ShopCategoryId,
  UserInventoryItem,
} from '../types';

export function normalizeOutfitId(raw?: string | null): CompanionOutfitId {
  switch (raw) {
    case 'lavender-hoodie':
    case 'purple-oversized-hoodie':
      return 'purple-oversized-hoodie';
    case 'starlight-cardigan':
    case 'coral-cardigan':
      return 'coral-cardigan';
    case 'lavender-pajamas':
      return 'lavender-pajamas';
    case 'neon-cyber-jacket':
    case 'casual-college':
      return 'casual-college';
    case 'formal-internship':
      return 'formal-internship';
    case 'winter-hearth-scarf':
    case 'winter-sweater':
      return 'winter-sweater';
    default:
      return 'purple-oversized-hoodie';
  }
}

export const DEFAULT_CHARACTER_APPEARANCE: CharacterAppearance = {
  outfitId: 'purple-oversized-hoodie',
  hairstyleId: 'short-bob',
  accessoryIds: ['hairpins', 'headphones'],
  personality: 'adaptive',
};

export interface WardrobeOutfitOption {
  id: Extract<
    CompanionOutfitId,
    | 'purple-oversized-hoodie'
    | 'coral-cardigan'
    | 'lavender-pajamas'
    | 'casual-college'
    | 'formal-internship'
    | 'winter-sweater'
  >;
  name: string;
  subtitle: string;
  primaryHex: string;
  secondaryHex: string;
  trimHex: string;
  standingSpriteUrl?: string;
  hasDedicatedSprite: boolean;
  unlockPriceCoins: number;
}

export const WARDROBE_OUTFITS: WardrobeOutfitOption[] = [
  {
    id: 'purple-oversized-hoodie',
    name: 'Purple Oversized Hoodie',
    subtitle: 'Signature twilight violet fleece & cargo pants',
    primaryHex: '#762BEE',
    secondaryHex: '#4E17A8',
    trimHex: '#E8D9FF',
    standingSpriteUrl: '/assets/characters/mira/standing.png',
    hasDedicatedSprite: true,
    unlockPriceCoins: 0,
  },
  {
    id: 'coral-cardigan',
    name: 'Coral Cardigan',
    subtitle: 'Knitted sunset cardigan over pleated plum skirt',
    primaryHex: '#FF686B',
    secondaryHex: '#6F347E',
    trimHex: '#FFF1E6',
    standingSpriteUrl: '/assets/characters/mira/standing-coral-cardigan.png',
    hasDedicatedSprite: true,
    unlockPriceCoins: 60,
  },
  {
    id: 'lavender-pajamas',
    name: 'Lavender Pajamas',
    subtitle: 'Cloud-soft lilac sleepwear for calm evenings',
    primaryHex: '#B695F8',
    secondaryHex: '#7E5DC4',
    trimHex: '#FFF9FC',
    hasDedicatedSprite: false,
    unlockPriceCoins: 90,
  },
  {
    id: 'casual-college',
    name: 'Casual College Outfit',
    subtitle: 'Campus knit vest, crisp collar & pleated skirt',
    primaryHex: '#4C338A',
    secondaryHex: '#2C1B59',
    trimHex: '#F7E7CE',
    hasDedicatedSprite: false,
    unlockPriceCoins: 110,
  },
  {
    id: 'formal-internship',
    name: 'Formal Internship Outfit',
    subtitle: 'Tailored dark plum blazer & ivory blouse',
    primaryHex: '#35215F',
    secondaryHex: '#1D113B',
    trimHex: '#FFD59A',
    hasDedicatedSprite: false,
    unlockPriceCoins: 140,
  },
  {
    id: 'winter-sweater',
    name: 'Winter Sweater',
    subtitle: 'Cream cable-knit sweater & hearth wool scarf',
    primaryHex: '#ECE2FA',
    secondaryHex: '#9D77D8',
    trimHex: '#FF8E88',
    hasDedicatedSprite: false,
    unlockPriceCoins: 120,
  },
];

export interface WardrobeHairstyleOption {
  id: CompanionHairstyleId;
  name: string;
  description: string;
  hasDedicatedSprite: boolean;
  priceCoins: number;
}

export const WARDROBE_HAIRSTYLES: WardrobeHairstyleOption[] = [
  {
    id: 'short-bob',
    name: 'Short Bob',
    description: 'Tousled dark-violet bob (Mira classic)',
    hasDedicatedSprite: true,
    priceCoins: 0,
  },
  {
    id: 'ponytail',
    name: 'High Ponytail',
    description: 'Tied high with a sunset silk band',
    hasDedicatedSprite: false,
    priceCoins: 45,
  },
  {
    id: 'long-hair',
    name: 'Long Flowing Hair',
    description: 'Shoulder-length dark indigo waves',
    hasDedicatedSprite: false,
    priceCoins: 65,
  },
  {
    id: 'messy-bun',
    name: 'Messy Study Bun',
    description: 'Pinned loose updo for focus sprints',
    hasDedicatedSprite: false,
    priceCoins: 55,
  },
  {
    id: 'braids',
    name: 'Twin Braids',
    description: 'Softly braided locks with ribbon ties',
    hasDedicatedSprite: false,
    priceCoins: 75,
  },
];

export interface WardrobeAccessoryOption {
  id: CompanionAccessoryId;
  name: string;
  description: string;
  priceCoins: number;
}

export const WARDROBE_ACCESSORIES: WardrobeAccessoryOption[] = [
  {
    id: 'hairpins',
    name: 'Star Hairpins',
    description: 'Five-point sunset orange temple clip',
    priceCoins: 0,
  },
  {
    id: 'headphones',
    name: 'Lavender Headphones',
    description: 'Pastel wireless studio headphones',
    priceCoins: 80,
  },
  {
    id: 'glasses',
    name: 'Round Study Glasses',
    description: 'Warm gold thin-rim optical glasses',
    priceCoins: 50,
  },
  {
    id: 'watches',
    name: 'Chrono Wristwatch',
    description: 'Minimalist lilac-strap analog watch',
    priceCoins: 70,
  },
  {
    id: 'headbands',
    name: 'Velvet Headband',
    description: 'Padded plum hairband for long sessions',
    priceCoins: 45,
  },
];

export const PERSONALITY_MODE_OPTIONS: Array<{
  id: CompanionPersonalityMode;
  label: string;
  summary: string;
}> = [
  {
    id: 'adaptive',
    label: 'Adaptive',
    summary: 'Matches your time of day, energy and study cadence',
  },
  {
    id: 'calm-companion',
    label: 'Calm Companion',
    summary: 'Gentle, peaceful encouragement with slow pacing',
  },
  {
    id: 'best-friend',
    label: 'Best Friend',
    summary: 'Warm, celebratory check-ins and lighthearted riddles',
  },
  {
    id: 'strict-mentor',
    label: 'Focused Mentor',
    summary: 'Crisp accountability without guilt or clutter',
  },
];

export interface PetSpeciesOption {
  id: PetSpeciesId;
  label: string;
  defaultName: string;
  sittingSpriteUrl: string;
  sleepingSpriteUrl?: string;
  widthPct: number;
  sleepWidthPct?: number;
  note: string;
}

export const PET_SPECIES_CATALOG: PetSpeciesOption[] = [
  {
    id: 'cat',
    label: 'Cat',
    defaultName: 'Mochi',
    sittingSpriteUrl: '/assets/pets/mochi-sitting.png',
    sleepingSpriteUrl: '/assets/pets/mochi-sleeping.png',
    widthPct: 8.8,
    sleepWidthPct: 11.4,
    note: 'Curled silver-lilac calico with soft purring breaths',
  },
  {
    id: 'puppy',
    label: 'Puppy',
    defaultName: 'Biscuit',
    sittingSpriteUrl: '/assets/pets/puppy-sitting.png',
    widthPct: 9.2,
    note: 'Cream Shiba-mix puff with coral collar & gold bell',
  },
  {
    id: 'bunny',
    label: 'Bunny',
    defaultName: 'Clover',
    sittingSpriteUrl: '/assets/pets/bunny-sitting.png',
    widthPct: 8.6,
    note: 'Pearl lop-eared bunny with lavender ribbon charm',
  },
  {
    id: 'hamster',
    label: 'Hamster',
    defaultName: 'Miso',
    sittingSpriteUrl: '/assets/pets/hamster-sitting.png',
    widthPct: 7.4,
    note: 'Round golden-peach dwarf hamster with lilac ribbon',
  },
];

export const PET_ACCESSORY_OPTIONS: Array<{
  id: PetAccessoryId;
  name: string;
  priceCoins: number;
  accentHex: string;
}> = [
  { id: 'none', name: 'Natural Coat', priceCoins: 0, accentHex: '#E8D9FF' },
  { id: 'pet-acc-coral-bell', name: 'Coral Bell Collar', priceCoins: 0, accentHex: '#FF686B' },
  { id: 'pet-acc-star-ribbon', name: 'Starlight Neck Bow', priceCoins: 25, accentHex: '#FFB347' },
  { id: 'pet-acc-lavender-bandana', name: 'Study Bandana', priceCoins: 35, accentHex: '#762BEE' },
  { id: 'pet-acc-tiny-beret', name: 'Artist Mini Beret', priceCoins: 50, accentHex: '#D8A2FF' },
];

export const SHOP_CATEGORY_TABS: Array<{ id: ShopCategoryId | 'all'; label: string }> = [
  { id: 'all', label: 'All Items' },
  { id: 'outfits', label: 'Outfits' },
  { id: 'hairstyles', label: 'Hairstyles' },
  { id: 'accessories', label: 'Accessories' },
  { id: 'decorations', label: 'Decorations' },
  { id: 'furniture', label: 'Furniture' },
  { id: 'lighting', label: 'Lighting' },
  { id: 'pet-accessories', label: 'Pet Accessories' },
  { id: 'room-themes', label: 'Room Themes' },
];

/**
 * Authoritative client-side mirror of PostgreSQL `shop_catalog`.
 * Items embedded permanently into `study-bedroom-shell.webp` do NOT stamp duplicate flat icons:
 * - Standalone props (`decor-indoor-plant`, `decor-telescope`, etc.) are movable on floor/desk/wall bounds.
 * - Upgrade items (`furniture-bookshelf-upgrade`, `furniture-gaming-chair`, `furniture-workbench-upgrade`, `lighting-moon-lamp`)
 *   apply targeted overlay enhancements on their anchored room zone without duplicating baked furniture.
 */
export const DEFAULT_SHOP_CATALOG: ShopCatalogItem[] = [
  {
    id: 'decor-indoor-plant',
    name: 'Indoor Plant',
    category: 'decorations',
    description: 'Lush potted pothos in striped lavender stoneware.',
    priceCoins: 15,
    assetPath: '/assets/decor/indoor-plant.png',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 10,
    roomPlacement: {
      xPct: 33,
      yPct: 78,
      scale: 1,
      zIndex: 36,
      bounds: { minX: 12, maxX: 90, minY: 42, maxY: 91 },
      mode: 'standalone',
    },
  },
  {
    id: 'lighting-moon-lamp',
    name: 'Moon Lamp',
    category: 'lighting',
    description: 'Warm glowing lunar orb casting golden ambient light.',
    priceCoins: 40,
    assetPath: '/assets/furniture/moon-lamp.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 20,
    roomPlacement: {
      xPct: 73,
      yPct: 49,
      scale: 1,
      zIndex: 28,
      bounds: { minX: 60, maxX: 82, minY: 42, maxY: 58 },
      mode: 'upgrade-overlay',
      upgradesTargetLabel: 'Desk Moon Lamp Glow',
    },
  },
  {
    id: 'coral-cardigan',
    name: 'Coral Cardigan',
    category: 'outfits',
    description: 'Soft knitted coral cardigan layered over a crisp collar and pleated plum skirt.',
    priceCoins: 60,
    assetPath: '/assets/characters/mira/standing-coral-cardigan.png',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 30,
  },
  {
    id: 'headphones',
    name: 'Studio Headphones',
    category: 'accessories',
    description: 'Signature pastel lavender over-ear wireless headphones.',
    priceCoins: 80,
    assetPath: '/assets/characters/mira/standing.png',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 40,
  },
  {
    id: 'furniture-bookshelf-upgrade',
    name: 'Bookshelf Upgrade',
    category: 'furniture',
    description: 'Illuminated oak bookshelf tiers with warm amber string lights.',
    priceCoins: 100,
    assetPath: '/assets/furniture/bookshelf.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 50,
    roomPlacement: {
      xPct: 16,
      yPct: 36,
      scale: 1,
      zIndex: 22,
      bounds: { minX: 10, maxX: 25, minY: 22, maxY: 52 },
      mode: 'upgrade-overlay',
      upgradesTargetLabel: 'Left Study Bookshelf',
    },
  },
  {
    id: 'decor-telescope',
    name: 'Telescope',
    category: 'decorations',
    description: 'Brass & lavender refractor telescope aimed past the bedroom window.',
    priceCoins: 150,
    assetPath: '/assets/decor/telescope.png',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 60,
    roomPlacement: {
      xPct: 28,
      yPct: 68,
      scale: 1,
      zIndex: 34,
      bounds: { minX: 14, maxX: 88, minY: 46, maxY: 89 },
      mode: 'standalone',
    },
  },
  {
    id: 'furniture-gaming-chair',
    name: 'Gaming Chair',
    category: 'furniture',
    description: 'Ergonomic pastel-violet and cream plush desk chair.',
    priceCoins: 180,
    assetPath: '/assets/decor/gaming-chair.png',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 70,
    roomPlacement: {
      xPct: 63.5,
      yPct: 66,
      scale: 1,
      zIndex: 27,
      bounds: { minX: 24, maxX: 86, minY: 50, maxY: 88 },
      mode: 'standalone',
    },
  },
  {
    id: 'furniture-workbench-upgrade',
    name: 'Electronics Workbench Upgrade',
    category: 'furniture',
    description: 'Dual-trace cyan oscilloscope waveform & illuminated soldering bench.',
    priceCoins: 250,
    assetPath: '/assets/furniture/workbench.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 80,
    roomPlacement: {
      xPct: 89,
      yPct: 60,
      scale: 1,
      zIndex: 24,
      bounds: { minX: 80, maxX: 94, minY: 45, maxY: 75 },
      mode: 'upgrade-overlay',
      upgradesTargetLabel: 'Right Engineering Bench',
    },
  },
  {
    id: 'purple-oversized-hoodie',
    name: 'Purple Oversized Hoodie',
    category: 'outfits',
    description: 'Mira signature cozy twilight-violet fleece hoodie.',
    priceCoins: 0,
    assetPath: '/assets/characters/mira/standing.png',
    isConsumable: false,
    starterOwned: true,
    sortOrder: 100,
  },
  {
    id: 'lavender-pajamas',
    name: 'Lavender Pajamas',
    category: 'outfits',
    description: 'Dreamy cloud-soft lilac loungewear set.',
    priceCoins: 90,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 110,
  },
  {
    id: 'casual-college',
    name: 'Casual College Outfit',
    category: 'outfits',
    description: 'Layered varsity knit vest and pleated skirt look.',
    priceCoins: 110,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 120,
  },
  {
    id: 'formal-internship',
    name: 'Formal Internship Outfit',
    category: 'outfits',
    description: 'Tailored plum blazer and crisp cream blouse.',
    priceCoins: 140,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 130,
  },
  {
    id: 'winter-sweater',
    name: 'Winter Sweater',
    category: 'outfits',
    description: 'Cable-knit cream turtleneck with a woven scarf.',
    priceCoins: 120,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 140,
  },
  {
    id: 'short-bob',
    name: 'Short Bob',
    category: 'hairstyles',
    description: 'Softly tousled dark-purple bob framing the cheeks.',
    priceCoins: 0,
    isConsumable: false,
    starterOwned: true,
    sortOrder: 200,
  },
  {
    id: 'ponytail',
    name: 'High Ponytail',
    category: 'hairstyles',
    description: 'Sleek high ponytail tied with a silk band.',
    priceCoins: 45,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 210,
  },
  {
    id: 'long-hair',
    name: 'Long Flowing Hair',
    category: 'hairstyles',
    description: 'Shoulder-sweeping dark violet locks.',
    priceCoins: 65,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 220,
  },
  {
    id: 'messy-bun',
    name: 'Cozy Messy Bun',
    category: 'hairstyles',
    description: 'Relaxed study bun secured for deep blocks.',
    priceCoins: 55,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 230,
  },
  {
    id: 'braids',
    name: 'Twin Braids',
    category: 'hairstyles',
    description: 'Neat braided tails framed with ribbon accents.',
    priceCoins: 75,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 240,
  },
  {
    id: 'hairpins',
    name: 'Star Hairpins',
    category: 'accessories',
    description: 'Iconic five-point sunset-orange temple star pin.',
    priceCoins: 0,
    isConsumable: false,
    starterOwned: true,
    sortOrder: 300,
  },
  {
    id: 'glasses',
    name: 'Round Study Glasses',
    category: 'accessories',
    description: 'Lightweight gold wireframes with soft tint.',
    priceCoins: 50,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 310,
  },
  {
    id: 'watches',
    name: 'Chrono Wristwatch',
    category: 'accessories',
    description: 'Delicate lavender-strap analog timepiece.',
    priceCoins: 70,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 320,
  },
  {
    id: 'headbands',
    name: 'Velvet Headband',
    category: 'accessories',
    description: 'Plush lavender padded headband.',
    priceCoins: 45,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 330,
  },
  {
    id: 'pet-acc-coral-bell',
    name: 'Coral Bell Collar',
    category: 'pet-accessories',
    description: 'Soft coral ribbon collar with a warm brass bell.',
    priceCoins: 0,
    isConsumable: false,
    starterOwned: true,
    sortOrder: 400,
  },
  {
    id: 'pet-acc-star-ribbon',
    name: 'Starlight Neck Bow',
    category: 'pet-accessories',
    description: 'Satin twilight bow with a golden star charm.',
    priceCoins: 25,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 410,
  },
  {
    id: 'pet-acc-lavender-bandana',
    name: 'Lavender Study Bandana',
    category: 'pet-accessories',
    description: 'Soft cotton triangle scarf for desk naps.',
    priceCoins: 35,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 420,
  },
  {
    id: 'pet-acc-tiny-beret',
    name: 'Cozy Artist Beret',
    category: 'pet-accessories',
    description: 'Miniature soft felt beret tucked between the ears.',
    priceCoins: 50,
    isConsumable: false,
    starterOwned: false,
    sortOrder: 430,
  },
  {
    id: 'item-fairy-lights',
    name: 'Warm String Fairy Lights',
    category: 'lighting',
    description: 'Delicate amber bulbs draped along bookshelves.',
    priceCoins: 35,
    assetPath: '/assets/furniture/bookshelf.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 500,
    roomPlacement: {
      xPct: 50,
      yPct: 14,
      scale: 1,
      zIndex: 21,
      bounds: { minX: 16, maxX: 84, minY: 8, maxY: 26 },
      mode: 'upgrade-overlay',
      upgradesTargetLabel: 'Overhead Fairy String Garland',
    },
  },
  {
    id: 'decor-sakura-mug',
    name: 'Sakura Ceramic Tea Set',
    category: 'decorations',
    description: 'Hand-painted stoneware teacup coaster set for study breaks.',
    priceCoins: 25,
    assetPath: '/assets/furniture/diary.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 510,
    roomPlacement: {
      xPct: 68,
      yPct: 53,
      scale: 1,
      zIndex: 29,
      bounds: { minX: 28, maxX: 78, minY: 46, maxY: 86 },
      mode: 'standalone',
    },
  },
  {
    id: 'item-succulent',
    name: 'Desk Succulent Trio',
    category: 'decorations',
    description: 'Low-maintenance pastel planters for sunny window ledges.',
    priceCoins: 20,
    assetPath: '/assets/furniture/plants.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 520,
    roomPlacement: {
      xPct: 78,
      yPct: 78,
      scale: 1,
      zIndex: 35,
      bounds: { minX: 12, maxX: 90, minY: 42, maxY: 91 },
      mode: 'standalone',
    },
  },
  {
    id: 'theme-starlight-observatory',
    name: 'Starlight Observatory Theme',
    category: 'room-themes',
    description: 'Celestial sapphire wash & luminous violet starlight reflections.',
    priceCoins: 220,
    assetPath: '/assets/scenery/midnight-galaxy.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 600,
  },
  {
    id: 'theme-sakura-tea-study',
    name: 'Sakura Tea Study Theme',
    category: 'room-themes',
    description: 'Warm blossom-pink lantern ambiance for calm evening journaling.',
    priceCoins: 240,
    assetPath: '/assets/scenery/sunset-dreams.webp',
    isConsumable: false,
    starterOwned: false,
    sortOrder: 610,
  },
];

export function createStarterInventoryItems(
  legacyUnlockedIds: string[] = []
): UserInventoryItem[] {
  const nowIso = new Date().toISOString();
  const map = new Map<string, UserInventoryItem>();

  for (const item of DEFAULT_SHOP_CATALOG) {
    if (item.starterOwned) {
      map.set(item.id, {
        itemId: item.id,
        equipped:
          item.id === 'purple-oversized-hoodie' ||
          item.id === 'short-bob' ||
          item.id === 'hairpins' ||
          item.id === 'pet-acc-coral-bell',
        acquiredVia: 'starter',
        purchasedAt: nowIso,
      });
    }
  }

  // Backward compatibility: existing users keep equivalent legacy unlocks & starter Moon Lamp / Headphones
  const legacySet = new Set(legacyUnlockedIds);
  if (legacySet.has('item-lamp')) {
    map.set('lighting-moon-lamp', {
      itemId: 'lighting-moon-lamp',
      equipped: true,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }
  if (legacySet.has('item-bookshelf')) {
    map.set('furniture-bookshelf-upgrade', {
      itemId: 'furniture-bookshelf-upgrade',
      equipped: false,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }
  if (legacySet.has('item-workbench')) {
    map.set('furniture-workbench-upgrade', {
      itemId: 'furniture-workbench-upgrade',
      equipped: false,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }
  if (legacySet.has('item-fairy-lights') || legacySet.has('item-starlight-halo')) {
    map.set('item-fairy-lights', {
      itemId: 'item-fairy-lights',
      equipped: false,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }
  if (legacySet.has('item-succulent')) {
    map.set('item-succulent', {
      itemId: 'item-succulent',
      equipped: false,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }
  if (legacySet.has('starlight-cardigan')) {
    map.set('coral-cardigan', {
      itemId: 'coral-cardigan',
      equipped: false,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }
  if (legacySet.has('winter-hearth-scarf')) {
    map.set('winter-sweater', {
      itemId: 'winter-sweater',
      equipped: false,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }
  if (legacySet.has('lavender-hoodie')) {
    map.set('headphones', {
      itemId: 'headphones',
      equipped: true,
      acquiredVia: 'migration',
      purchasedAt: nowIso,
    });
  }

  return Array.from(map.values());
}

/**
 * Clamps furniture & movable decor positions inside grounded perspective zones
 * so dragged objects never clip outside the room stage or float in sky windows.
 */
export function clampRoomItemPlacement(
  itemId: string,
  rawX: number,
  rawY: number,
  zIndex?: number
): PlacedRoomItem {
  const catalogDef = DEFAULT_SHOP_CATALOG.find((c) => c.id === itemId);
  const bounds = catalogDef?.roomPlacement?.bounds ?? {
    minX: 12,
    maxX: 90,
    minY: 42,
    maxY: 91,
  };
  const xPct = Math.round(Math.max(bounds.minX, Math.min(bounds.maxX, rawX)) * 10) / 10;
  const yPct = Math.round(Math.max(bounds.minY, Math.min(bounds.maxY, rawY)) * 10) / 10;
  return {
    itemId,
    xPct,
    yPct,
    scale: catalogDef?.roomPlacement?.scale ?? 1,
    zIndex: zIndex ?? catalogDef?.roomPlacement?.zIndex ?? 34,
  };
}

/**
 * Determines organic pet behavior driven by focus sessions, breaks, and local time.
 * Zero inactivity penalties — quiet evening just brings cozy rest.
 */
export function resolveNaturalPetBehavior(opts: {
  isFocusing: boolean;
  isOnBreak: boolean;
  hourOfDay: number;
  manualOverride?: PetActivityState | null;
}): PetActivityState {
  if (opts.manualOverride) return opts.manualOverride;
  if (opts.isOnBreak) return 'playing';
  if (opts.isFocusing) return 'sitting';
  if (opts.hourOfDay >= 22 || opts.hourOfDay < 6) return 'sleeping';
  if (opts.hourOfDay >= 7 && opts.hourOfDay <= 10) return 'stretching';
  return 'sitting';
}
