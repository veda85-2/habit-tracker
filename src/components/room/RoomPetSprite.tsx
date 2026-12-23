import { memo } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import { ROOM_PET_SPECIES_ASSETS } from '../../services/roomAssetManifest';
import { PET_SPECIES_CATALOG } from '../../services/shopCatalog';
import type {
  PetAccessoryId,
  PetActivityState,
  PetCoatId,
  PetSpeciesId,
} from '../../types';
import { cn } from '../../utils/cn';

interface RoomPetSpriteProps {
  name: string;
  species?: PetSpeciesId;
  coat: PetCoatId;
  accessory?: PetAccessoryId;
  activity: PetActivityState;
  animationsEnabled: boolean;
  nightLit?: boolean;
  highlightInteractive?: boolean;
  onClick?: () => void;
}

const COAT_FILTER: Record<PetCoatId, string> = {
  lavender: '',
  calico: 'sepia(0.28) saturate(1.22) hue-rotate(-14deg)',
  tuxedo: 'brightness(0.72) contrast(1.22) saturate(0.7)',
  cream: 'sepia(0.18) brightness(1.04) saturate(0.92)',
};

const ACTIVITY_LABELS: Record<PetActivityState, string> = {
  sleeping: 'Sleeping',
  walking: 'Strolling',
  stretching: 'Stretching',
  playing: 'Playful',
  sitting: 'Resting calmly',
};

export const RoomPetSprite = memo(function RoomPetSprite({
  name,
  species = 'cat',
  coat,
  accessory = 'pet-acc-coral-bell',
  activity,
  animationsEnabled,
  nightLit = false,
  highlightInteractive = false,
  onClick,
}: RoomPetSpriteProps) {
  const osReducedMotion = usePrefersReducedMotion();
  const allowMotion = animationsEnabled && !osReducedMotion;

  const isSleeping = activity === 'sleeping';
  const isPlaying = activity === 'playing';
  const isWalking = activity === 'walking';
  const isStretching = activity === 'stretching';

  const speciesAssets = ROOM_PET_SPECIES_ASSETS[species] ?? ROOM_PET_SPECIES_ASSETS.cat;
  const speciesMeta =
    PET_SPECIES_CATALOG.find((s) => s.id === species) ?? PET_SPECIES_CATALOG[0]!;

  const spriteSrc =
    isSleeping && speciesAssets.sleeping
      ? speciesAssets.sleeping
      : speciesAssets.sitting;

  const baseWidth =
    isSleeping && speciesMeta.sleepWidthPct
      ? speciesMeta.sleepWidthPct
      : speciesMeta.widthPct;

  const anchor = isSleeping
    ? { leftPct: 44.5, topPct: 72.5, widthPct: baseWidth }
    : isWalking
      ? { leftPct: 37.5, topPct: 62.5, widthPct: baseWidth * 0.96 }
      : isStretching
        ? { leftPct: 46.0, topPct: 61.8, widthPct: baseWidth }
        : { leftPct: 44.5, topPct: 61.5, widthPct: baseWidth };

  const coatCss = COAT_FILTER[coat] ?? '';
  const brightnessCss = isSleeping && !speciesAssets.sleeping ? 'brightness(0.92)' : nightLit ? 'brightness(0.84)' : '';

  const motionAnimate = !allowMotion
    ? {}
    : isPlaying
      ? { y: [0, -7, 0, -4, 0], rotate: [0, -3, 3, 0] }
      : isWalking
        ? { x: [0, 14, 0, -10, 0], y: [0, -2.5, 0, -2, 0] }
        : isStretching
          ? { scaleX: [1, 1.07, 1], scaleY: [1, 0.94, 1], y: [0, 2, 0] }
          : isSleeping
            ? { scaleY: [1, 1.028, 1] }
            : { y: [0, -2, 0] };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name} the ${speciesMeta.label.toLowerCase()} (${ACTIVITY_LABELS[activity]}) — tap to customize or play`}
      style={{
        left: `${anchor.leftPct}%`,
        top: `${anchor.topPct}%`,
        width: `${anchor.widthPct}%`,
      }}
      className={cn(
        'group absolute z-35 -translate-x-1/2 select-none cursor-pointer focus-visible:outline-none',
        'transition-all duration-300 hover:scale-[1.04] active:scale-[0.96]'
      )}
    >
      {/* Grounded contact shadow on plush lavender floor rug */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[82%] h-3 rounded-full bg-[#211441]/38 blur-sm"
      />

      <motion.div
        animate={motionAnimate}
        transition={{
          duration: isPlaying ? 0.72 : isWalking ? 4.2 : isStretching ? 2.4 : 3.4,
          repeat: isPlaying ? 2 : Infinity,
          ease: 'easeInOut',
        }}
        className="wallpaper-anim relative"
      >
        <img
          src={spriteSrc}
          alt={`${name} the ${speciesMeta.label.toLowerCase()}`}
          loading="lazy"
          decoding="async"
          draggable={false}
          style={{
            filter: [
              coatCss,
              brightnessCss,
              'drop-shadow(0 4px 10px rgba(22,13,48,0.34))',
            ]
              .filter(Boolean)
              .join(' '),
          }}
          className={cn(
            'block w-full h-auto rounded-xl transition-all',
            'group-focus-visible:ring-2 group-focus-visible:ring-[#FFF9FC]',
            highlightInteractive && 'drop-shadow-[0_0_12px_rgba(255,226,166,0.42)]'
          )}
        />

        {/* Delicate Layered Pet Accessory */}
        {accessory === 'pet-acc-tiny-beret' && !isSleeping && (
          <svg
            aria-hidden="true"
            viewBox="0 0 80 34"
            className="pointer-events-none absolute left-1/2 -top-[4%] -translate-x-1/2 w-[48%] drop-shadow-sm"
          >
            <ellipse cx="40" cy="20" rx="28" ry="11" fill="#D8A2FF" stroke="#2D1B4E" strokeWidth="2.2" />
            <path d="M40 9 Q44 3 47 7" stroke="#2D1B4E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </svg>
        )}

        {accessory === 'pet-acc-star-ribbon' && !isSleeping && (
          <svg
            aria-hidden="true"
            viewBox="0 0 60 30"
            className="pointer-events-none absolute left-[46%] top-[43%] -translate-x-1/2 w-[32%]"
          >
            <polygon points="10,8 28,15 10,22" fill="#762BEE" stroke="#2D1B4E" strokeWidth="1.8" />
            <polygon points="48,8 30,15 48,22" fill="#762BEE" stroke="#2D1B4E" strokeWidth="1.8" />
            <circle cx="29" cy="15" r="5.2" fill="#FFD166" stroke="#2D1B4E" strokeWidth="1.6" />
          </svg>
        )}

        {accessory === 'pet-acc-lavender-bandana' && !isSleeping && (
          <svg
            aria-hidden="true"
            viewBox="0 0 70 34"
            className="pointer-events-none absolute left-[47%] top-[42%] -translate-x-1/2 w-[40%]"
          >
            <path
              d="M8 6 Q35 16 62 6 L36 31 Z"
              fill="#762BEE"
              stroke="#E8D9FF"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        )}

        {/* Calm Sleeping Zzz Indicator */}
        {isSleeping && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 right-0 text-[11px] font-bold text-[#E8D9FF] drop-shadow-md animate-pulse"
          >
            z z
          </span>
        )}
      </motion.div>

      <span
        className={cn(
          'pointer-events-none absolute left-1/2 -top-7 -translate-x-1/2 whitespace-nowrap',
          'rounded-full bg-[#160D30]/85 border border-[#E8D9FF]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFF9FC] backdrop-blur-md shadow-md',
          'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity'
        )}
      >
        {name} · {speciesMeta.label} · {ACTIVITY_LABELS[activity]}
      </span>
    </button>
  );
});
