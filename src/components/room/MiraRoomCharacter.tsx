import { memo } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import {
  MIRA_POSE_SPECS,
  resolveMiraSpriteForOutfit,
  type MiraPoseId,
} from '../../services/roomAssetManifest';
import {
  COMPANION_OUTFIT_CATALOG,
} from '../../services/roomCatalog';
import {
  WARDROBE_HAIRSTYLES,
  normalizeOutfitId,
} from '../../services/shopCatalog';
import type { CharacterAppearance, CompanionOutfitId } from '../../types';
import { cn } from '../../utils/cn';

interface MiraRoomCharacterProps {
  name: string;
  pose: MiraPoseId;
  outfitId: CompanionOutfitId;
  appearance?: CharacterAppearance;
  animationsEnabled: boolean;
  nightLit?: boolean;
  highlightInteractive?: boolean;
  onClick?: () => void;
}

export const MiraRoomCharacter = memo(function MiraRoomCharacter({
  name,
  pose,
  outfitId,
  appearance,
  animationsEnabled,
  nightLit = false,
  highlightInteractive = false,
  onClick,
}: MiraRoomCharacterProps) {
  const osReducedMotion = usePrefersReducedMotion();
  const allowMotion = animationsEnabled && !osReducedMotion;

  const canonicalOutfit = normalizeOutfitId(appearance?.outfitId ?? outfitId);
  const spec = MIRA_POSE_SPECS[pose] ?? MIRA_POSE_SPECS['sitting-desk'];
  const spriteMeta = resolveMiraSpriteForOutfit(pose, canonicalOutfit);
  const isSeatedCoralSprite = spriteMeta.imageUrl.includes('sitting-coral-cardigan.png');
  const resolvedAnchor = isSeatedCoralSprite
    ? {
        ...spec.anchor,
        leftPct: 56.2,
        topPct: 29.8,
        widthPct: 16.2,
      }
    : spec.anchor;
  const outfit =
    COMPANION_OUTFIT_CATALOG.find((o) => o.id === canonicalOutfit) ??
    COMPANION_OUTFIT_CATALOG[0]!;
  const hairstyle = WARDROBE_HAIRSTYLES.find(
    (h) => h.id === (appearance?.hairstyleId ?? 'short-bob')
  );
  const accessoryIds = appearance?.accessoryIds ?? ['hairpins', 'headphones'];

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
      aria-label={`${name} (${spec.label}) — open wardrobe and appearance settings`}
      style={{
        left: `${resolvedAnchor.leftPct}%`,
        top: `${resolvedAnchor.topPct}%`,
        width: `${resolvedAnchor.widthPct}%`,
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
          bottom: `${resolvedAnchor.shadowOffsetBottomPct}%`,
          width: `${resolvedAnchor.shadowWidthPct}%`,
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
          src={spriteMeta.imageUrl}
          alt={`${name} — ${spec.label} wearing ${outfit.name}`}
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
            highlightInteractive && 'drop-shadow-[0_0_16px_rgba(255,226,166,0.42)]'
          )}
        />

        {/* Delicate Layered Accessory Overlays for Standing Pose */}
        {pose === 'standing' && accessoryIds.includes('glasses') && (
          <svg
            aria-hidden="true"
            viewBox="0 0 120 40"
            className="pointer-events-none absolute left-1/2 top-[13.5%] -translate-x-1/2 w-[28%]"
          >
            <circle cx="34" cy="20" r="13" fill="rgba(232,217,255,0.12)" stroke="#F6C873" strokeWidth="2.4" />
            <circle cx="86" cy="20" r="13" fill="rgba(232,217,255,0.12)" stroke="#F6C873" strokeWidth="2.4" />
            <path d="M47 20 Q60 15 73 20" fill="none" stroke="#F6C873" strokeWidth="2.2" />
          </svg>
        )}

        {pose === 'standing' && accessoryIds.includes('headbands') && (
          <svg
            aria-hidden="true"
            viewBox="0 0 140 50"
            className="pointer-events-none absolute left-1/2 top-[1.2%] -translate-x-1/2 w-[36%]"
          >
            <path
              d="M16 42 Q70 4 124 42"
              fill="none"
              stroke="#762BEE"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <circle cx="102" cy="18" r="5" fill="#FF686B" />
          </svg>
        )}

        {pose === 'standing' && accessoryIds.includes('watches') && (
          <span
            aria-hidden="true"
            title="Chrono Wristwatch equipped"
            className="pointer-events-none absolute left-[24%] top-[49.5%] h-2 w-2 rounded-full bg-[#FFD166] ring-2 ring-[#762BEE] shadow-xs"
          />
        )}
      </motion.div>

      {/* Hover / Focus Caption Pill */}
      <span
        className={cn(
          'pointer-events-none absolute left-1/2 -top-7 -translate-x-1/2 whitespace-nowrap',
          'rounded-full bg-[#160D30]/85 border border-[#E8D9FF]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFF9FC] backdrop-blur-md shadow-md',
          'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity'
        )}
      >
        {name} · {outfit.name}
        {hairstyle && hairstyle.id !== 'short-bob' ? ` · ${hairstyle.name}` : ''}
      </span>
    </button>
  );
});
