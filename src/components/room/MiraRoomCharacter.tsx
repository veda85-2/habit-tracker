import { memo } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import { COMPANION_OUTFIT_CATALOG } from '../../services/roomCatalog';
import {
  MIRA_POSE_SPECS,
  type MiraPoseId,
} from '../../services/roomAssetManifest';
import type { CompanionOutfitId } from '../../types';
import { cn } from '../../utils/cn';

interface MiraRoomCharacterProps {
  name: string;
  pose: MiraPoseId;
  outfitId: CompanionOutfitId;
  animationsEnabled: boolean;
  nightLit?: boolean;
  highlightInteractive?: boolean;
  onClick?: () => void;
}

export const MiraRoomCharacter = memo(function MiraRoomCharacter({
  name,
  pose,
  outfitId,
  animationsEnabled,
  nightLit = false,
  highlightInteractive = false,
  onClick,
}: MiraRoomCharacterProps) {
  const osReducedMotion = usePrefersReducedMotion();
  const allowMotion = animationsEnabled && !osReducedMotion;

  const spec = MIRA_POSE_SPECS[pose] ?? MIRA_POSE_SPECS['sitting-desk'];
  const outfit =
    COMPANION_OUTFIT_CATALOG.find((o) => o.id === outfitId) ??
    COMPANION_OUTFIT_CATALOG[0]!;

  const isCelebrating = pose === 'celebrating';
  const isTypingOrStudying = pose === 'typing' || pose === 'studying';

  const subtleMotion = !allowMotion
    ? {}
    : isCelebrating
      ? { y: [0, -8, 0, -4, 0] }
      : isTypingOrStudying
        ? { y: [0, -1.8, 0], rotate: [0, -0.4, 0.3, 0] }
        : { y: [0, -2.5, 0] };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name} (${spec.label}) — open wardrobe and companion actions`}
      style={{
        left: `${spec.anchor.leftPct}%`,
        top: `${spec.anchor.topPct}%`,
        width: `${spec.anchor.widthPct}%`,
      }}
      className={cn(
        'group absolute z-30 -translate-x-1/2 select-none cursor-pointer focus-visible:outline-none',
        'transition-transform duration-200 hover:scale-[1.018] active:scale-[0.985]'
      )}
    >
      {/* Grounded contact shadow anchoring character to chair cushion / bed / rug */}
      <span
        aria-hidden="true"
        style={{
          bottom: `${spec.anchor.shadowOffsetBottomPct}%`,
          width: `${spec.anchor.shadowWidthPct}%`,
        }}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 h-4 rounded-full bg-[#160D30]/40 blur-md"
      />

      <motion.div
        animate={subtleMotion}
        transition={{
          duration: isCelebrating ? 1.1 : 3.6,
          repeat: isCelebrating ? 2 : Infinity,
          ease: 'easeInOut',
        }}
        className="wallpaper-anim relative"
      >
        <img
          src={spec.imageUrl}
          alt={`${name} — ${spec.label}`}
          loading="lazy"
          decoding="async"
          draggable={false}
          style={{
            filter: nightLit
              ? 'brightness(0.84) contrast(1.04) drop-shadow(0 6px 14px rgba(22,13,48,0.45))'
              : 'drop-shadow(0 6px 14px rgba(22,13,48,0.34))',
          }}
          className={cn(
            'block w-full h-auto transition-all duration-300',
            'group-hover:brightness-[1.05] group-focus-visible:ring-2 group-focus-visible:ring-[#FFF9FC] rounded-2xl',
            highlightInteractive && 'ring-1 ring-[#FFE2A6]/45 rounded-2xl'
          )}
        />
      </motion.div>

      {/* Hover / Focus Caption Pill */}
      <span
        className={cn(
          'pointer-events-none absolute left-1/2 -top-7 -translate-x-1/2 whitespace-nowrap',
          'rounded-full bg-[#160D30]/82 border border-[#E8D9FF]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFF9FC] backdrop-blur-md shadow-md',
          'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity'
        )}
      >
        {name} · {spec.label}
        {outfit.id !== 'lavender-hoodie' ? ` · ${outfit.name}` : ''}
      </span>
    </button>
  );
});
