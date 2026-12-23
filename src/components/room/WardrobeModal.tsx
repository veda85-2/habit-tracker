import { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Palette,
  RotateCcw,
  Shirt,
  Sparkles,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_CHARACTER_APPEARANCE,
  PERSONALITY_MODE_OPTIONS,
  WARDROBE_ACCESSORIES,
  WARDROBE_HAIRSTYLES,
  WARDROBE_OUTFITS,
  normalizeOutfitId,
} from '../../services/shopCatalog';
import type {
  CharacterAppearance,
  CompanionAccessoryId,
  CompanionHairstyleId,
  CompanionOutfitId,
  UserInventoryItem,
} from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';

type WardrobeTab = 'outfits' | 'hairstyles' | 'accessories' | 'personality';

interface WardrobeModalProps {
  companionName: string;
  initialAppearance: CharacterAppearance;
  inventory: UserInventoryItem[];
  coinBalance: number;
  onSave: (appearance: CharacterAppearance) => Promise<void>;
  onPurchaseItem: (itemId: string) => Promise<{ ok: boolean; message?: string }>;
  onOpenShop: (initialCategory?: 'outfits' | 'hairstyles' | 'accessories') => void;
  onClose: () => void;
}

export function WardrobeModal({
  companionName,
  initialAppearance,
  inventory,
  coinBalance,
  onSave,
  onPurchaseItem,
  onOpenShop,
  onClose,
}: WardrobeModalProps) {
  const [draft, setDraft] = useState<CharacterAppearance>(() => ({
    ...initialAppearance,
    outfitId: normalizeOutfitId(initialAppearance.outfitId),
    accessoryIds: [...initialAppearance.accessoryIds],
  }));
  const [tab, setTab] = useState<WardrobeTab>('outfits');
  const [saving, setSaving] = useState(false);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const ownedSet = useMemo(
    () => new Set(inventory.map((i) => i.itemId)),
    [inventory]
  );

  const selectedOutfitMeta =
    WARDROBE_OUTFITS.find((o) => o.id === normalizeOutfitId(draft.outfitId)) ??
    WARDROBE_OUTFITS[0]!;
  const selectedHairMeta =
    WARDROBE_HAIRSTYLES.find((h) => h.id === draft.hairstyleId) ??
    WARDROBE_HAIRSTYLES[0]!;

  // Show actual dedicated illustrated sprite whenever available cleanly (Hoodie vs Coral Cardigan)
  const previewSpriteUrl =
    selectedOutfitMeta.standingSpriteUrl ?? '/assets/characters/mira/standing.png';

  const hasUnsavedChanges = useMemo(() => {
    const normInit = normalizeOutfitId(initialAppearance.outfitId);
    if (normalizeOutfitId(draft.outfitId) !== normInit) return true;
    if (draft.hairstyleId !== initialAppearance.hairstyleId) return true;
    if (draft.personality !== initialAppearance.personality) return true;
    const a = [...draft.accessoryIds].sort().join(',');
    const b = [...initialAppearance.accessoryIds].sort().join(',');
    return a !== b;
  }, [draft, initialAppearance]);

  const isOutfitOwned = (id: CompanionOutfitId, price: number) =>
    price === 0 || ownedSet.has(id) || (id === 'coral-cardigan' && ownedSet.has('starlight-cardigan'));

  const isHairOwned = (id: CompanionHairstyleId, price: number) =>
    price === 0 || ownedSet.has(id);

  const isAccessoryOwned = (id: CompanionAccessoryId, price: number) =>
    price === 0 || ownedSet.has(id);

  const toggleAccessory = (id: CompanionAccessoryId) => {
    setDraft((prev) => {
      const exists = prev.accessoryIds.includes(id);
      return {
        ...prev,
        accessoryIds: exists
          ? prev.accessoryIds.filter((a) => a !== id)
          : [...prev.accessoryIds, id],
      };
    });
  };

  const handleQuickBuy = async (itemId: string, onSuccessSelect: () => void) => {
    setBuyingId(itemId);
    setFeedback(null);
    try {
      const res = await onPurchaseItem(itemId);
      if (res.ok) {
        onSuccessSelect();
      } else if (res.message) {
        setFeedback(res.message);
      }
    } finally {
      setBuyingId(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setDraft({
      ...DEFAULT_CHARACTER_APPEARANCE,
      accessoryIds: [...DEFAULT_CHARACTER_APPEARANCE.accessoryIds],
    });
    setFeedback('Reset preview to classic signature look (click Save to apply).');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${companionName} Wardrobe`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#120926]/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90dvh] overflow-hidden flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#E8D9FF]/24 bg-[#1C1036]/96 text-[#FFF9FC] shadow-[0_28px_70px_-14px_rgba(7,3,20,0.9)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E8D9FF]/14 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#762BEE]/25 text-[#FFD166]">
              <Shirt className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-editorial text-lg sm:text-xl font-bold leading-tight text-[#FFF9FC]">
                {companionName} Wardrobe & Personality
              </h2>
              <p className="text-xs text-[#E8D9FF]/75">
                Preview styles side-by-side before saving changes to your room
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2A1952] border border-[#E8D9FF]/18 px-3 py-1 text-xs font-bold tabular-nums">
              <Coins className="h-3.5 w-3.5 text-[#FFD166]" />
              {coinBalance}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cancel without saving"
              className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 md:grid-cols-[290px_minmax(0,1fr)] flex-1 min-h-0 overflow-y-auto md:overflow-hidden">
          {/* Left Studio Live Preview Stage */}
          <div className="relative flex flex-col items-center justify-between bg-[radial-gradient(circle_at_top,rgba(118,43,238,0.28),rgba(20,11,40,0.92))] border-b md:border-b-0 md:border-r border-[#E8D9FF]/14 p-5">
            <div className="w-full flex items-center justify-between text-[11px] font-semibold text-[#E8D9FF]/80">
              <span>Live Character Preview</span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px]',
                  selectedOutfitMeta.hasDedicatedSprite && selectedHairMeta.hasDedicatedSprite
                    ? 'bg-[#36D399]/20 text-[#9BF0C9]'
                    : 'bg-[#FFB347]/18 text-[#FFE2A6]'
                )}
              >
                {selectedOutfitMeta.hasDedicatedSprite && selectedHairMeta.hasDedicatedSprite
                  ? 'Full illustration'
                  : 'Layered preview'}
              </span>
            </div>

            <div className="relative my-3 flex h-[280px] sm:h-[320px] w-full items-center justify-center">
              <img
                src={previewSpriteUrl}
                alt={`${companionName} previewing ${selectedOutfitMeta.name}`}
                className="h-full w-auto max-w-full object-contain drop-shadow-[0_14px_26px_rgba(16,8,34,0.65)] transition-all duration-300"
              />

              {/* Layered vector overlays visible immediately in wardrobe preview */}
              {draft.accessoryIds.includes('glasses') && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 40"
                  className="pointer-events-none absolute top-[12.5%] left-1/2 -translate-x-1/2 w-[78px]"
                >
                  <circle cx="34" cy="20" r="13" fill="rgba(232,217,255,0.14)" stroke="#F6C873" strokeWidth="2.4" />
                  <circle cx="86" cy="20" r="13" fill="rgba(232,217,255,0.14)" stroke="#F6C873" strokeWidth="2.4" />
                  <path d="M47 20 Q60 15 73 20" fill="none" stroke="#F6C873" strokeWidth="2.2" />
                </svg>
              )}

              {draft.accessoryIds.includes('headbands') && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 140 50"
                  className="pointer-events-none absolute top-[2%] left-1/2 -translate-x-1/2 w-[104px]"
                >
                  <path
                    d="M16 42 Q70 4 124 42"
                    fill="none"
                    stroke="#762BEE"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <circle cx="102" cy="18" r="5" fill="#FF686B" />
                </svg>
              )}

              {draft.accessoryIds.includes('watches') && (
                <span className="pointer-events-none absolute left-[34%] top-[49%] inline-flex items-center gap-1 rounded-full bg-[#160D30]/85 border border-[#FFD166]/60 px-1.5 py-0.5 text-[9px] font-bold text-[#FFD166]">
                  Watch
                </span>
              )}
            </div>

            <div className="w-full rounded-2xl bg-[#160D30]/80 border border-[#E8D9FF]/16 p-3 space-y-1.5 text-center">
              <p className="text-xs font-bold text-[#FFF9FC]">
                {selectedOutfitMeta.name} · {selectedHairMeta.name}
              </p>
              <p className="text-[11px] text-[#E8D9FF]/75">
                {draft.accessoryIds.length > 0
                  ? `${draft.accessoryIds.length} accessory layer${draft.accessoryIds.length > 1 ? 's' : ''} active`
                  : 'Minimal look (no accessories)'}
              </p>
              {(!selectedOutfitMeta.hasDedicatedSprite || !selectedHairMeta.hasDedicatedSprite) && (
                <p className="text-[10px] text-[#FFD9A0]/85 leading-snug">
                  Uses layered preview badge; dedicated multi-pose sprite sheet listed in asset manifest.
                </p>
              )}
            </div>
          </div>

          {/* Right Selection Tabs */}
          <div className="flex flex-col min-h-0 md:overflow-y-auto p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'outfits', label: 'Outfits', icon: Shirt },
                  { id: 'hairstyles', label: 'Hairstyles', icon: Palette },
                  { id: 'accessories', label: 'Accessories', icon: Sparkles },
                  { id: 'personality', label: 'Personality', icon: UserCheck },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'bg-[#762BEE] text-[#FFF9FC]'
                        : 'bg-[#251649] text-[#E8D9FF] hover:bg-[#311F5E]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div className="rounded-xl border border-[#FFB347]/35 bg-[#FFB347]/12 px-3 py-2 text-xs text-[#FFE8B3]">
                {feedback}
              </div>
            )}

            {/* OUTFITS TAB */}
            {tab === 'outfits' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WARDROBE_OUTFITS.map((outfit) => {
                  const owned = isOutfitOwned(outfit.id, outfit.unlockPriceCoins);
                  const selected = normalizeOutfitId(draft.outfitId) === outfit.id;
                  return (
                    <div
                      key={outfit.id}
                      className={cn(
                        'rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-2.5',
                        selected
                          ? 'border-[#FF9B9E] bg-[#762BEE]/26'
                          : 'border-[#E8D9FF]/16 bg-[#241645]/80'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-7 w-7 shrink-0 rounded-xl border border-white/25"
                            style={{
                              background: `linear-gradient(135deg, ${outfit.primaryHex}, ${outfit.secondaryHex})`,
                            }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#FFF9FC] truncate">
                              {outfit.name}
                            </p>
                            <p className="text-[11px] text-[#E8D9FF]/75 leading-snug">
                              {outfit.subtitle}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[10px] text-[#E8D9FF]/70">
                          {outfit.hasDedicatedSprite ? 'Custom sprite ready' : 'Layered preview'}
                        </span>
                        {owned ? (
                          <Button
                            size="sm"
                            variant={selected ? 'primary' : 'secondary'}
                            onClick={() => setDraft((prev) => ({ ...prev, outfitId: outfit.id }))}
                          >
                            {selected ? (
                              <>
                                <Check className="h-3 w-3" /> Selected
                              </>
                            ) : (
                              'Preview & Wear'
                            )}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="coral"
                            disabled={buyingId === outfit.id}
                            onClick={() =>
                              void handleQuickBuy(outfit.id, () =>
                                setDraft((prev) => ({ ...prev, outfitId: outfit.id }))
                              )
                            }
                          >
                            <Coins className="h-3 w-3" />
                            {buyingId === outfit.id ? 'Buying...' : `${outfit.unlockPriceCoins} coins`}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* HAIRSTYLES TAB */}
            {tab === 'hairstyles' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WARDROBE_HAIRSTYLES.map((hair) => {
                  const owned = isHairOwned(hair.id, hair.priceCoins);
                  const selected = draft.hairstyleId === hair.id;
                  return (
                    <div
                      key={hair.id}
                      className={cn(
                        'rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-2',
                        selected
                          ? 'border-[#FF9B9E] bg-[#762BEE]/26'
                          : 'border-[#E8D9FF]/16 bg-[#241645]/80'
                      )}
                    >
                      <div>
                        <p className="text-xs font-bold text-[#FFF9FC]">{hair.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#E8D9FF]/75">{hair.description}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[10px] text-[#E8D9FF]/65">
                          {hair.hasDedicatedSprite ? 'Base character hair' : 'Manifest asset variant'}
                        </span>
                        {owned ? (
                          <Button
                            size="sm"
                            variant={selected ? 'primary' : 'secondary'}
                            onClick={() => setDraft((prev) => ({ ...prev, hairstyleId: hair.id }))}
                          >
                            {selected ? 'Active' : 'Select'}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="coral"
                            disabled={buyingId === hair.id}
                            onClick={() =>
                              void handleQuickBuy(hair.id, () =>
                                setDraft((prev) => ({ ...prev, hairstyleId: hair.id }))
                              )
                            }
                          >
                            <Coins className="h-3 w-3" /> {hair.priceCoins}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ACCESSORIES TAB */}
            {tab === 'accessories' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WARDROBE_ACCESSORIES.map((acc) => {
                  const owned = isAccessoryOwned(acc.id, acc.priceCoins);
                  const active = draft.accessoryIds.includes(acc.id);
                  return (
                    <div
                      key={acc.id}
                      className={cn(
                        'rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-2',
                        active
                          ? 'border-[#FF9B9E] bg-[#762BEE]/26'
                          : 'border-[#E8D9FF]/16 bg-[#241645]/80'
                      )}
                    >
                      <div>
                        <p className="text-xs font-bold text-[#FFF9FC]">{acc.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#E8D9FF]/75">{acc.description}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        {owned ? (
                          <Button
                            size="sm"
                            variant={active ? 'primary' : 'secondary'}
                            onClick={() => toggleAccessory(acc.id)}
                          >
                            {active ? 'Wearing · Remove' : 'Equip'}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="coral"
                            disabled={buyingId === acc.id}
                            onClick={() =>
                              void handleQuickBuy(acc.id, () =>
                                setDraft((prev) => ({
                                  ...prev,
                                  accessoryIds: prev.accessoryIds.includes(acc.id)
                                    ? prev.accessoryIds
                                    : [...prev.accessoryIds, acc.id],
                                }))
                              )
                            }
                          >
                            <Coins className="h-3 w-3" /> Buy · {acc.priceCoins}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* PERSONALITY TAB */}
            {tab === 'personality' && (
              <div className="space-y-2.5">
                {PERSONALITY_MODE_OPTIONS.map((opt) => {
                  const active = draft.personality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, personality: opt.id }))}
                      className={cn(
                        'w-full rounded-2xl border p-3.5 text-left transition-all cursor-pointer flex items-center justify-between gap-3',
                        active
                          ? 'border-[#FF9B9E] bg-[#762BEE]/26'
                          : 'border-[#E8D9FF]/16 bg-[#241645]/80 hover:border-[#E8D9FF]/35'
                      )}
                    >
                      <div>
                        <p className="text-sm font-bold text-[#FFF9FC]">{opt.label}</p>
                        <p className="mt-0.5 text-xs text-[#E8D9FF]/75">{opt.summary}</p>
                      </div>
                      {active && <Check className="h-4 w-4 text-[#FFD166] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-1 flex items-center justify-between text-xs text-[#E8D9FF]/70">
              <button
                type="button"
                onClick={() =>
                  onOpenShop(tab === 'personality' ? 'outfits' : tab)
                }
                className="inline-flex items-center gap-1.5 text-[#FFD166] hover:underline cursor-pointer"
              >
                <Store className="h-3.5 w-3.5" />
                Browse full Bloom Shop catalog
              </button>
            </div>
          </div>
        </div>

        {/* Footer Controls: Reset | Cancel without saving | Save appearance */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8D9FF]/14 bg-[#150B2A]/95 px-5 py-3.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-[#E8D9FF] hover:text-[#FFF9FC] hover:bg-[#FFF9FC]/12"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset appearance
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              className="bg-[#2B1B54] text-[#FFF9FC] border-[#E8D9FF]/25 hover:bg-[#3A2470]"
            >
              Cancel without saving
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : hasUnsavedChanges ? 'Save appearance' : 'Save & Close'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
