import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import type { PetActivityState, PetCoatId } from '../../types';
import { cn } from '../../utils/cn';

interface InteractivePetCatProps {
  name: string;
  coat: PetCoatId;
  collarColor: string;
  activity: PetActivityState;
  animationsEnabled?: boolean;
  onClick?: () => void;
  className?: string;
}

const COAT_PALETTES: Record<
  PetCoatId,
  { body: string; earInner: string; stripe: string; belly: string }
> = {
  lavender: {
    body: '#D8C5FF',
    earInner: '#FF9EAA',
    stripe: '#9573DB',
    belly: '#FFF9FC',
  },
  calico: {
    body: '#FFF6EB',
    earInner: '#FF9EAA',
    stripe: '#F29A63',
    belly: '#FFF9FC',
  },
  tuxedo: {
    body: '#2C1E4A',
    earInner: '#FF9EAA',
    stripe: '#1A1130',
    belly: '#FFF9FC',
  },
  cream: {
    body: '#FFE8D2',
    earInner: '#FF9EAA',
    stripe: '#DFB692',
    belly: '#FFFDF8',
  },
};

export function InteractivePetCat({
  name,
  coat,
  collarColor,
  activity,
  animationsEnabled = true,
  onClick,
  className,
}: InteractivePetCatProps) {
  const reducedMotion = usePrefersReducedMotion();
  const allowMotion = animationsEnabled && !reducedMotion;
  const palette = COAT_PALETTES[coat] ?? COAT_PALETTES.lavender;

  const isSleeping = activity === 'sleeping';
  const isPlaying = activity === 'playing';
  const isWalking = activity === 'walking';

  const bodyAnimate = !allowMotion
    ? {}
    : isPlaying
      ? { y: [0, -7, 0], rotate: [0, -4, 4, 0] }
      : isWalking
        ? { x: [0, 8, 0, -6, 0], y: [0, -2, 0, -2, 0] }
        : isSleeping
          ? { scaleY: [1, 1.03, 1] }
          : { y: [0, -2, 0] };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name} the study cat — tap to pet`}
      className={cn(
        'relative inline-flex items-center justify-center h-16 w-16 sm:h-20 sm:w-20 cursor-pointer select-none focus-visible:outline-[#762BEE]',
        className
      )}
    >
      <motion.svg
        viewBox="0 0 120 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-[0_6px_12px_rgba(22,13,48,0.3)]"
        animate={bodyAnimate}
        transition={{
          duration: isPlaying ? 0.65 : isWalking ? 3.2 : 3.4,
          repeat: isPlaying ? 1 : Infinity,
          ease: 'easeInOut',
        }}
      >
        {isPlaying && (
          <path
            d="M84 22C84 18 89 16 91 19C93 16 98 18 98 22C98 27 91 32 91 32C91 32 84 27 84 22Z"
            fill="#FF686B"
          />
        )}

        {isSleeping && (
          <text
            x="84"
            y="30"
            fill="#E8D9FF"
            fontSize="13"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            zZ
          </text>
        )}

        {/* Curled Swaying Tail */}
        <motion.path
          d="M82 82C98 82 106 68 99 56C95 50 88 53 91 61C93 66 89 74 79 75"
          stroke={palette.body}
          strokeWidth="9"
          strokeLinecap="round"
          animate={allowMotion ? { rotate: [0, 8, -4, 0] } : {}}
          style={{ originX: '82px', originY: '82px' }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Body */}
        <ellipse
          cx="60"
          cy="78"
          rx={isSleeping ? '29' : '24'}
          ry={isSleeping ? '18' : '21'}
          fill={palette.body}
          stroke="#211441"
          strokeWidth="2"
        />

        {/* Belly Patch */}
        {!isSleeping && (
          <ellipse cx="60" cy="82" rx="13" ry="13" fill={palette.belly} />
        )}

        {/* Ears */}
        <path
          d="M36 42L34 18L52 32Z"
          fill={palette.body}
          stroke="#211441"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M38 38L37 24L47 33Z" fill={palette.earInner} />
        <path
          d="M84 42L86 18L68 32Z"
          fill={palette.body}
          stroke="#211441"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M82 38L83 24L73 33Z" fill={palette.earInner} />

        {/* Head */}
        <ellipse
          cx="60"
          cy="48"
          rx="25"
          ry="20"
          fill={palette.body}
          stroke="#211441"
          strokeWidth="2"
        />

        {/* Forehead Markings */}
        <path d="M55 30V37M60 29V38M65 30V37" stroke={palette.stripe} strokeWidth="2.5" strokeLinecap="round" />

        {/* Collar + Bell */}
        <path d="M41 64C53 69 67 69 79 64" stroke={collarColor} strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="60" cy="69" r="3.5" fill="#FFD479" stroke="#211441" strokeWidth="1.2" />

        {/* Eyes */}
        {isSleeping ? (
          <g stroke="#211441" strokeWidth="2.2" strokeLinecap="round">
            <path d="M45 48C48 51 52 51 54 48" />
            <path d="M66 48C68 51 72 51 75 48" />
          </g>
        ) : isPlaying ? (
          <g stroke="#211441" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M45 48C48 43 52 43 55 48" />
            <path d="M65 48C68 43 72 43 75 48" />
          </g>
        ) : (
          <g>
            <circle cx="49" cy="47" r="4" fill="#211441" />
            <circle cx="48" cy="45.5" r="1.4" fill="#FFF9FC" />
            <circle cx="71" cy="47" r="4" fill="#211441" />
            <circle cx="70" cy="45.5" r="1.4" fill="#FFF9FC" />
          </g>
        )}

        {/* Nose & Whiskers */}
        <polygon points="58,52 62,52 60,55" fill="#FF8590" />
        <path d="M31 48H39M30 53H39M81 48H89M81 53H90" stroke="#211441" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
      </motion.svg>
    </button>
  );
}
