import { useMemo, useState } from 'react';
import { Check, Coins, Eye, EyeOff, Heart, Sparkles } from 'lucide-react';
import {
  PET_ACCESSORY_OPTIONS,
  PET_SPECIES_CATALOG,
} from '../../services/shopCatalog';
import type {
  PetAccessoryId,
  PetActivityState,
  PetCoatId,
  PetSpeciesId,
  UserInventoryItem,
  VirtualPetPreferences,
} from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { InputField } from '../ui/Input';

interface PetCustomizerPanelProps {
  pet: VirtualPetPreferences;
  petActivity: PetActivityState;
  inventory: UserInventoryItem[];
  onUpdatePet: (patch: Partial<VirtualPetPreferences>) => Promise<void>;
  onSetActivity: (activity: PetActivityState | null) => void;
  onPurchaseItem: (itemId: string) => Promise<{ ok: boolean; message?: string }>;
}

const COAT_OPTIONS: Array<{ id: PetCoatId; label: string; dot: string }> = [
  { id: 'lavender', label: 'Lavender', dot: '#C8B0F5' },
  { id: 'calico', label: 'Calico', dot: '#F4A688' },
  { id: 'tuxedo', label: 'Tuxedo', dot: '#3A3154' },
  { id: 'cream', label: 'Cream', dot: '#F8ECD7' },
];

export function PetCustomizerPanel({
  pet,
  petActivity,
  inventory,
  onUpdatePet,
  onSetActivity,
  onPurchaseItem,
}: PetCustomizerPanelProps) {
  const [nameDraft, setNameDraft] = useState(pet.name);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const ownedSet = useMemo(() => new Set(inventory.map((i) => i.itemId)), [inventory]);
  const currentSpecies =
    PET_SPECIES_CATALOG.find((s) => s.id === (pet.species ?? 'cat')) ??
    PET_SPECIES_CATALOG[0]!;

  const selectSpecies = async (speciesId: PetSpeciesId) => {
    const meta = PET_SPECIES_CATALOG.find((s) => s.id === speciesId);
    const usesDefaultOldName = PET_SPECIES_CATALOG.some((s) => s.defaultName === pet.name);
    const nextName = usesDefaultOldName && meta ? meta.defaultName : pet.name;
    setNameDraft(nextName);
    await onUpdatePet({ species: speciesId, name: nextName, enabled: true });
    onSetActivity('playing');
  };

  const handleBuyAccessory = async (accId: PetAccessoryId) => {
    setBuyingId(accId);
    setFeedback(null);
    try {
      const res = await onPurchaseItem(accId);
      if (res.ok) {
        await onUpdatePet({ accessory: accId });
      } else if (res.message) {
        setFeedback(res.message);
      }
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E8D9FF]/16 bg-[#241645]/85 p-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-14 w-14 shrink-0 rounded-2xl bg-[#160D30]/80 p-1.5 flex items-center justify-center border border-[#E8D9FF]/16">
            <img
              src={currentSpecies.sittingSpriteUrl}
              alt={pet.name}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#FFF9FC] truncate">
              {pet.name} ({currentSpecies.label})
            </p>
            <p className="text-[11px] text-[#E8D9FF]/75">{currentSpecies.note}</p>
          </div>
        </div>

        <Button
          size="sm"
          variant={pet.enabled ? 'secondary' : 'primary'}
          onClick={() => void onUpdatePet({ enabled: !pet.enabled })}
        >
          {pet.enabled ? (
            <>
              <EyeOff className="h-3.5 w-3.5" /> Hide Pet
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" /> Show Pet
            </>
          )}
        </Button>
      </div>

      {/* Species Chooser */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#E8D9FF]/75">
          Companion Species
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PET_SPECIES_CATALOG.map((sp) => {
            const active = (pet.species ?? 'cat') === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => void selectSpecies(sp.id)}
                className={cn(
                  'rounded-2xl border p-2.5 flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer',
                  active
                    ? 'border-[#FF9B9E] bg-[#762BEE]/28'
                    : 'border-[#E8D9FF]/16 bg-[#241645]/75 hover:border-[#E8D9FF]/35'
                )}
              >
                <div className="h-14 w-14 rounded-xl bg-[#160D30]/75 p-1 flex items-center justify-center">
                  <img
                    src={sp.sittingSpriteUrl}
                    alt={sp.label}
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="text-xs font-bold text-[#FFF9FC]">{sp.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Name + Natural Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField
          label="Pet Name"
          value={nameDraft}
          maxLength={20}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => {
            if (nameDraft.trim()) void onUpdatePet({ name: nameDraft.trim() });
          }}
        />
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-[#E8D9FF]/80">
            Coat Tint
          </span>
          <div className="flex flex-wrap gap-1.5">
            {COAT_OPTIONS.map((c) => {
              const active = pet.coat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => void onUpdatePet({ coat: c.id })}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium cursor-pointer',
                    active
                      ? 'border-[#FF9B9E] bg-[#762BEE]/28 text-[#FFF9FC]'
                      : 'border-[#E8D9FF]/16 bg-[#241645]/75 text-[#E8D9FF]'
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.dot }} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pet Mood / Interaction */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#E8D9FF]/75">
          Mood & Interaction
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'playing', label: 'Playful Hop' },
              { id: 'walking', label: 'Stroll Carpet' },
              { id: 'stretching', label: 'Gentle Stretch' },
              { id: 'sitting', label: 'Calm Sit' },
              { id: 'sleeping', label: 'Cozy Nap' },
            ] as const
          ).map((act) => (
            <Button
              key={act.id}
              size="sm"
              variant={petActivity === act.id ? 'primary' : 'secondary'}
              onClick={() => onSetActivity(act.id)}
            >
              {act.id === 'playing' && <Heart className="h-3 w-3 text-[#FF686B]" />}
              {act.label}
            </Button>
          ))}
          <Button
            size="sm"
            variant="ghost"
            className="text-[#E8D9FF]/80"
            onClick={() => onSetActivity(null)}
          >
            <Sparkles className="h-3 w-3" /> Auto by Time & Focus
          </Button>
        </div>
      </div>

      {/* Pet Accessories */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#E8D9FF]/75">
          Pet Accessories
        </p>
        {feedback && (
          <p className="rounded-xl border border-[#FFB347]/30 bg-[#FFB347]/10 px-3 py-1.5 text-xs text-[#FFE8B3]">
            {feedback}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PET_ACCESSORY_OPTIONS.map((acc) => {
            const owned = acc.id === 'none' || acc.priceCoins === 0 || ownedSet.has(acc.id);
            const active = (pet.accessory ?? 'pet-acc-coral-bell') === acc.id;
            return (
              <div
                key={acc.id}
                className={cn(
                  'rounded-xl border px-3 py-2 flex items-center justify-between gap-2',
                  active
                    ? 'border-[#FF9B9E] bg-[#762BEE]/25'
                    : 'border-[#E8D9FF]/16 bg-[#241645]/75'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: acc.accentHex }}
                  />
                  <span className="text-xs font-semibold truncate">{acc.name}</span>
                </div>
                {owned ? (
                  <Button
                    size="sm"
                    variant={active ? 'primary' : 'secondary'}
                    onClick={() => void onUpdatePet({ accessory: acc.id })}
                  >
                    {active ? (
                      <>
                        <Check className="h-3 w-3" /> Worn
                      </>
                    ) : (
                      'Equip'
                    )}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="coral"
                    disabled={buyingId === acc.id}
                    onClick={() => void handleBuyAccessory(acc.id)}
                  >
                    <Coins className="h-3 w-3" />
                    {buyingId === acc.id ? '...' : acc.priceCoins}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
