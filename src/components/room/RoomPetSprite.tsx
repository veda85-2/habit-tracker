import { memo } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import { ROOM_PET_ASSETS } from '../../services/roomAssetManifest';
import type { PetActivityState, PetCoatId } from '../../types';
import { cn } from '../../utils/cn';

interface RoomPetSpriteProps {
  name: string;
  coat: PetCoatId;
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

export const RoomPetSprite = memo(function RoomPetSprite({
  name,
  coat,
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

  const spriteSrc = isSleeping ? ROOM_PET_ASSETS.sleeping : ROOM_PET_ASSETS.sitting;

  const anchor = isSleeping
    ? { leftPct: 44.5, topPct: 72.5, widthPct: 11.4 }
    : isWalking
      ? { leftPct: 37.5, topPct: 61.5, widthPct: 8.6 }
      : { leftPct: 44.5, topPct: 61.0, widthPct: 8.8 };

  const coatCss = COAT_FILTER[coat] ?? '';
  const brightnessCss = nightLit ? 'brightness(0.84)' : '';

  const motionAnimate = !allowMotion
    ? {}
    : isPlaying
      ? { y: [0, -6, 0], rotate: [0, -2.5, 2.5, 0] }
      : isWalking
        ? { x: [0, 10, 0, -6, 0], y: [0, -2, 0] }
        : isSleeping
          ? { scaleY: [1, 1.022, 1] }
          : { y: [0, -2, 0] };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name} the cat (${activity}) — tap to interact`}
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
          duration: isPlaying ? 0.6 : isWalking ? 3.8 : 3.4,
          repeat: isPlaying ? 1 : Infinity,
          ease: 'easeInOut',
        }}
        className="wallpaper-anim relative"
      >
        <img
          src={spriteSrc}
          alt={`${name} the study cat`}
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
            highlightInteractive && 'ring-1 ring-[#FFE2A6]/50'
          )}
        />
      </motion.div>

      <span
        className={cn(
          'pointer-events-none absolute left-1/2 -top-7 -translate-x-1/2 whitespace-nowrap',
          'rounded-full bg-[#160D30]/82 border border-[#E8D9FF]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFF9FC] backdrop-blur-md shadow-md',
          'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity'
        )}
      >
        {name} · {isSleeping ? 'Napping' : isPlaying ? 'Playful' : isWalking ? 'Strolling' : 'Purring'}
      </span>
    </button>
  );
});
