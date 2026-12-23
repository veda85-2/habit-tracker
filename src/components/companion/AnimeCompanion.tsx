import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import { COMPANION_OUTFIT_CATALOG } from '../../services/roomCatalog';
import type { CompanionOutfitId, CompanionState } from '../../types';
import { cn } from '../../utils/cn';

export interface AnimeCompanionProps {
  state: CompanionState;
  name?: string;
  outfitId?: CompanionOutfitId;
  animationsEnabled?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  className?: string;
}

function getFriendlyCompanionAriaLabel(name: string, state: CompanionState): string {
  switch (state) {
    case 'waving':
      return `${name}, your anime study companion, waving hello`;
    case 'studying':
    case 'reading':
      return `${name} studying beside you`;
    case 'coding':
      return `${name} coding in headphones`;
    case 'journaling':
    case 'writing':
      return `${name} writing in an open journal`;
    case 'stretching':
      return `${name} taking a gentle stretch break`;
    case 'listening':
      return `${name} listening to focus music`;
    case 'playing-with-pet':
      return `${name} playing cheerfully with your companion cat`;
    case 'celebrating':
    case 'happy-jump':
    case 'flower-celebration':
      return `${name} celebrating your progress`;
    case 'pointing-watch':
      return `${name} pointing toward a wristwatch for your reminder`;
    case 'sleeping':
    case 'sleepy':
    case 'resting':
      return `${name} resting quietly`;
    default:
      return `${name}, your productivity companion`;
  }
}

/**
 * Original layered SVG animated anime productivity companion:
 * - Short dark purple bob hair with flowing strands
 * - Orange 5-point star hairpin
 * - Lavender over-ear headphones
 * - Unlockable hoodie/cardigan/jacket outfits
 */
export function AnimeCompanion({
  state,
  name = 'Mira',
  outfitId = 'lavender-hoodie',
  animationsEnabled = true,
  size = 'md',
  onClick,
  className,
}: AnimeCompanionProps) {
  const osReducedMotion = usePrefersReducedMotion();
  const allowMotion = animationsEnabled && !osReducedMotion;

  const [isBlinking, setIsBlinking] = useState(false);

  const outfit =
    COMPANION_OUTFIT_CATALOG.find((o) => o.id === outfitId) ??
    COMPANION_OUTFIT_CATALOG[0]!;

  useEffect(() => {
    if (!allowMotion) return;
    if (
      state === 'sleeping' ||
      state === 'resting' ||
      state === 'celebrating' ||
      state === 'happy-jump' ||
      state === 'flower-celebration'
    ) {
      return;
    }

    const blinkInterval = window.setInterval(() => {
      setIsBlinking(true);
      window.setTimeout(() => setIsBlinking(false), 160);
    }, 3900);

    return () => window.clearInterval(blinkInterval);
  }, [allowMotion, state]);

  const sizeClass =
    size === 'xl'
      ? 'h-48 w-44 sm:h-56 sm:w-52'
      : size === 'lg'
        ? 'h-36 w-32 sm:h-44 sm:w-40'
        : size === 'sm'
          ? 'h-20 w-20'
          : 'h-28 w-24 sm:h-32 sm:w-28';

  const isClosedEyes =
    state === 'sleeping' || state === 'resting' || state === 'blinking' || isBlinking;
  const isHappyEyes =
    state === 'celebrating' ||
    state === 'happy-jump' ||
    state === 'flower-celebration' ||
    state === 'playful' ||
    state === 'waving' ||
    state === 'playing-with-pet' ||
    state === 'stretching';
  const isFocusedEyes =
    state === 'studying' ||
    state === 'reading' ||
    state === 'writing' ||
    state === 'coding' ||
    state === 'journaling';
  const isSleepy = state === 'sleepy';
  const wearingHeadphonesOnHead =
    state === 'studying' ||
    state === 'reading' ||
    state === 'writing' ||
    state === 'coding' ||
    state === 'journaling' ||
    state === 'listening' ||
    state === 'pointing-watch';

  const isCelebrating =
    state === 'celebrating' || state === 'happy-jump' || state === 'flower-celebration';
  const isWaving = state === 'waving';
  const isPointingWatch = state === 'pointing-watch';
  const isWriting =
    state === 'writing' || state === 'studying' || state === 'reading' || state === 'journaling';
  const isCoding = state === 'coding';
  const isStretching = state === 'stretching';

  const bodyAnimate = !allowMotion
    ? {}
    : isCelebrating
      ? { y: [0, -10, 0, -6, 0], scaleY: [1, 1.03, 0.98, 1.02, 1] }
      : state === 'listening' || state === 'playing-with-pet'
        ? { y: [0, -2.5, 0], rotate: [0, -1.6, 1.6, 0] }
        : state === 'stretching'
          ? { y: [0, -4, 0], scaleY: [1, 1.04, 1] }
          : state === 'sleeping' || state === 'resting'
            ? { y: [2, 4, 2], scaleY: [0.98, 1, 0.98] }
            : { y: [0, -2.5, 0], scaleY: [1, 1.014, 1] };

  const bodyTransition = isCelebrating
    ? { duration: 0.95, ease: 'easeOut' as const }
    : {
        duration: state === 'sleeping' || state === 'resting' ? 4.2 : state === 'listening' ? 2.1 : 3.4,
        repeat: Infinity,
        ease: 'easeInOut' as const,
      };

  const hairSwayAnimate = !allowMotion
    ? {}
    : {
        rotate:
          state === 'playful' || isCelebrating
            ? [0, -2.8, 2.5, -1.4, 0]
            : [0, 1.4, -1.1, 0],
      };

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      {...(onClick
        ? {
            type: 'button' as const,
            onClick,
            'aria-label': `${getFriendlyCompanionAriaLabel(name, state)} — tap to interact`,
          }
        : {
            role: 'img' as const,
            'aria-label': getFriendlyCompanionAriaLabel(name, state),
          })}
      className={cn(
        'relative inline-flex items-center justify-center select-none transition-transform focus-visible:outline-[#762BEE]',
        onClick && 'cursor-pointer hover:scale-[1.03] active:scale-95',
        sizeClass,
        className
      )}
    >
      <motion.svg
        viewBox="0 0 220 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-[0_10px_22px_rgba(22,13,48,0.34)]"
        animate={bodyAnimate}
        transition={bodyTransition}
      >
        <defs>
          <linearGradient id="animeOutfitGrad" x1="110" y1="115" x2="110" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={outfit.primaryHex} />
            <stop offset="100%" stopColor={outfit.secondaryHex} />
          </linearGradient>
          <linearGradient id="animeHairGrad" x1="60" y1="22" x2="155" y2="145" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B266E" />
            <stop offset="52%" stopColor="#25184B" />
            <stop offset="100%" stopColor="#180F35" />
          </linearGradient>
          <linearGradient id="animeEyeIris" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A1754" />
            <stop offset="55%" stopColor="#6828DA" />
            <stop offset="100%" stopColor="#C49CFF" />
          </linearGradient>
          <linearGradient id="skinGrad" x1="110" y1="55" x2="110" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE9E1" />
            <stop offset="100%" stopColor="#FAD3C8" />
          </linearGradient>
        </defs>

        {isCelebrating && (
          <g>
            <path d="M36 46L39 54L47 57L39 60L36 68L33 60L25 57L33 54Z" fill="#FF686B" />
            <path d="M184 36L187 44L195 47L187 50L184 58L181 50L173 47L181 44Z" fill="#FFB347" />
            <circle cx="52" cy="24" r="4" fill="#E8D9FF" />
            <circle cx="168" cy="72" r="3.5" fill="#FF686B" />
          </g>
        )}

        {state === 'playing-with-pet' && (
          <path
            d="M178 46C178 41 184 38 187 43C190 38 196 41 196 46C196 52 187 58 187 58C187 58 178 52 178 46Z"
            fill="#FF686B"
          />
        )}

        {state === 'listening' && (
          <g opacity="0.9">
            <path
              d="M174 50V32L188 28V44"
              stroke="#E8D9FF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="170" cy="51" r="4" fill="#FF686B" />
            <circle cx="184" cy="45" r="4" fill="#E8D9FF" />
          </g>
        )}

        {(state === 'sleeping' || state === 'resting') && (
          <g fill="#E8D9FF" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            <text x="156" y="48" fontSize="14">z</text>
            <text x="171" y="34" fontSize="18">z</text>
          </g>
        )}

        {/* Back Hair Layer */}
        <motion.g
          style={{ originX: '110px', originY: '75px' }}
          animate={hairSwayAnimate}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M52 84C48 112 52 136 66 146C74 152 82 145 84 134L136 134C138 145 147 152 155 146C168 136 172 110 168 82C162 42 138 22 110 22C82 22 57 42 52 84Z"
            fill="url(#animeHairGrad)"
          />
        </motion.g>

        {/* Hoodie / Collar Fold */}
        <path
          d="M66 138C74 124 92 120 110 120C128 120 146 124 154 138C158 145 152 154 142 152H78C68 154 62 145 66 138Z"
          fill={outfit.secondaryHex}
          stroke="#211441"
          strokeWidth="2"
        />

        {/* Outfit Torso */}
        <path
          d="M52 212C54 166 72 138 110 138C148 138 166 166 168 212C168 221 161 226 150 226H70C59 226 52 221 52 212Z"
          fill="url(#animeOutfitGrad)"
          stroke="#211441"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        <path
          d="M84 188H136L142 220H78L84 188Z"
          fill={outfit.secondaryHex}
          fillOpacity="0.6"
          stroke="#1B0E36"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Drawstrings / Trim */}
        <path
          d="M99 144C97 156 97 167 99 177M121 144C123 156 123 167 121 177"
          stroke={outfit.trimHex}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="99" cy="179" r="2.6" fill="#FF686B" />
        <circle cx="121" cy="179" r="2.6" fill="#FF686B" />

        {/* Cozy Scarf trim for Hearth / Winter Sweater outfits */}
        {(outfitId === 'winter-hearth-scarf' || outfitId === 'winter-sweater') && (
          <path
            d="M72 136C92 147 128 147 148 136C151 148 142 157 124 156L114 176L98 156C82 156 70 148 72 136Z"
            fill="#FFE4CA"
            stroke="#211441"
            strokeWidth="1.6"
          />
        )}

        {/* Headphones around neck when NOT on head */}
        {!wearingHeadphonesOnHead && (
          <g>
            <path
              d="M78 134C82 150 96 156 110 156C124 156 138 150 142 134"
              stroke="#D8C2FF"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <rect
              x="71"
              y="130"
              width="15"
              height="21"
              rx="7.5"
              transform="rotate(-14 71 130)"
              fill="#EFE6FF"
              stroke="#46149D"
              strokeWidth="1.8"
            />
            <rect
              x="134"
              y="126"
              width="15"
              height="21"
              rx="7.5"
              transform="rotate(14 134 126)"
              fill="#EFE6FF"
              stroke="#46149D"
              strokeWidth="1.8"
            />
          </g>
        )}

        {/* Neck */}
        <path d="M99 116V137C105 142 115 142 121 137V116Z" fill="#FAD3C8" />
        <path d="M99 121C106 126 114 126 121 121" stroke="#EAB3A6" strokeWidth="1.5" fill="none" />

        {/* Head & Chin */}
        <path
          d="M72 78C72 49 89 35 110 35C131 35 148 49 148 78C148 102 132 122 110 124C88 122 72 102 72 78Z"
          fill="url(#skinGrad)"
          stroke="#2E194D"
          strokeWidth="1.8"
        />

        <ellipse cx="86" cy="98" rx="7.5" ry="4" fill="#FF8590" fillOpacity="0.46" />
        <ellipse cx="134" cy="98" rx="7.5" ry="4" fill="#FF8590" fillOpacity="0.46" />

        {/* Eyes */}
        {isClosedEyes ? (
          <g stroke="#241340" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M83 87C87 91 93 91 97 87" />
            <path d="M123 87C127 91 133 91 137 87" />
          </g>
        ) : isHappyEyes ? (
          <g stroke="#241340" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M82 88C86 80 94 80 98 88" />
            <path d="M122 88C126 80 134 80 138 88" />
          </g>
        ) : (
          <g>
            <ellipse cx="90" cy="86" rx="7.8" ry={isSleepy ? 5.2 : 8.8} fill="#FFF9FC" />
            <ellipse cx="90.5" cy="86.5" rx="6.1" ry={isSleepy ? 4.4 : 7.3} fill="url(#animeEyeIris)" />
            <circle cx="90.5" cy="86.5" r="2.7" fill="#180D30" />
            <circle cx="88" cy="83.3" r="2.1" fill="#FFF9FC" />
            <circle cx="93.2" cy="89.5" r="1.1" fill="#FFF9FC" fillOpacity="0.9" />
            <path
              d={isFocusedEyes ? 'M81.5 81C86 78 94 78.5 98.5 82' : 'M81 80C86 75.5 94.5 76 99 81'}
              stroke="#1E0F3A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <ellipse cx="130" cy="86" rx="7.8" ry={isSleepy ? 5.2 : 8.8} fill="#FFF9FC" />
            <ellipse cx="129.5" cy="86.5" rx="6.1" ry={isSleepy ? 4.4 : 7.3} fill="url(#animeEyeIris)" />
            <circle cx="129.5" cy="86.5" r="2.7" fill="#180D30" />
            <circle cx="127" cy="83.3" r="2.1" fill="#FFF9FC" />
            <circle cx="132.2" cy="89.5" r="1.1" fill="#FFF9FC" fillOpacity="0.9" />
            <path
              d={isFocusedEyes ? 'M121.5 82C126 78.5 134 78 138.5 81' : 'M121 81C125.5 76 134 75.5 139 80'}
              stroke="#1E0F3A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        )}

        <circle cx="110" cy="96" r="0.9" fill="#C98A7E" />
        {isCelebrating || isWaving || state === 'playing-with-pet' ? (
          <path
            d="M103 104C106.5 111 113.5 111 117 104Z"
            fill="#FF7D85"
            stroke="#2E194D"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        ) : state === 'sleeping' || state === 'resting' ? (
          <circle cx="110" cy="105" r="2" fill="#D98B86" />
        ) : (
          <path
            d={
              isPointingWatch || isFocusedEyes
                ? 'M105.5 105.5C108.5 107.5 112 107.2 114.8 105.2'
                : 'M104 104.5C107.5 108.5 112.5 108.5 116 104.5'
            }
            stroke="#2E194D"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Front Hair & Orange 5-Point Star Hairpin */}
        <path
          d="M66 78C65 44 86 24 112 24C138 24 156 44 154 79C152 94 148 110 144 118C144 98 144 76 137 64C133 74 127 80 124 82C125 71 122 60 116 54C112 66 104 75 97 79C99 67 97 58 93 52C88 64 81 74 75 80C75 92 75 106 76 118C70 108 67 92 66 78Z"
          fill="url(#animeHairGrad)"
          stroke="#190E33"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M84 44C96 36 122 36 135 46"
          stroke="#7A57CC"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
        <path
          d="M135.5 47.5L138 52.8L143.8 53.5L139.5 57.5L140.6 63.2L135.5 60.4L130.4 63.2L131.5 57.5L127.2 53.5L133 52.8Z"
          fill="#FF8A3D"
          stroke="#5C2000"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="134.5" cy="54" r="1.4" fill="#FFE29E" />

        {/* Headphones when worn over ears */}
        {wearingHeadphonesOnHead && (
          <g>
            <path
              d="M64 78C64 41 85 20 110 20C135 20 156 41 156 78"
              stroke="#E8D9FF"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <rect
              x="56"
              y="69"
              width="16"
              height="27"
              rx="8"
              fill="#EFE6FF"
              stroke="#4D19A8"
              strokeWidth="2"
            />
            <circle cx="63" cy="82.5" r="3.2" fill="#762BEE" fillOpacity="0.7" />
            <rect
              x="148"
              y="69"
              width="16"
              height="27"
              rx="8"
              fill="#EFE6FF"
              stroke="#4D19A8"
              strokeWidth="2"
            />
            <circle cx="157" cy="82.5" r="3.2" fill="#762BEE" fillOpacity="0.7" />
          </g>
        )}

        {/* Activity Arms & Props */}
        {isWaving && (
          <g>
            <path
              d="M64 154C50 168 50 192 64 205"
              stroke={outfit.secondaryHex}
              strokeWidth="18"
              strokeLinecap="round"
            />
            <motion.g
              style={{ originX: '158px', originY: '155px' }}
              animate={allowMotion ? { rotate: [0, -14, 10, -12, 0] } : {}}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path
                d="M158 156C174 142 184 126 184 110"
                stroke={outfit.primaryHex}
                strokeWidth="18"
                strokeLinecap="round"
              />
              <circle cx="185" cy="102" r="9.5" fill="#FFE6DD" stroke="#2E194D" strokeWidth="1.5" />
            </motion.g>
          </g>
        )}

        {isStretching && (
          <g>
            <path
              d="M66 152C44 124 44 86 58 64"
              stroke={outfit.secondaryHex}
              strokeWidth="16"
              strokeLinecap="round"
            />
            <circle cx="60" cy="57" r="8.5" fill="#FFE6DD" stroke="#2E194D" strokeWidth="1.4" />
            <path
              d="M154 152C176 124 176 86 162 64"
              stroke={outfit.primaryHex}
              strokeWidth="16"
              strokeLinecap="round"
            />
            <circle cx="160" cy="57" r="8.5" fill="#FFE6DD" stroke="#2E194D" strokeWidth="1.4" />
          </g>
        )}

        {isPointingWatch && (
          <g>
            <path
              d="M66 154C50 168 62 188 88 188"
              stroke={outfit.secondaryHex}
              strokeWidth="17"
              strokeLinecap="round"
            />
            <circle cx="93" cy="187" r="10.5" fill="#FFF9FC" stroke="#762BEE" strokeWidth="2.6" />
            <path d="M93 181.5V187L97.5 189.5" stroke="#FF686B" strokeWidth="2" strokeLinecap="round" />
            <motion.g
              animate={allowMotion ? { x: [0, -4, 0] } : {}}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path
                d="M156 156C166 176 146 192 120 189"
                stroke={outfit.primaryHex}
                strokeWidth="17"
                strokeLinecap="round"
              />
              <circle cx="115" cy="189" r="7.5" fill="#FFE6DD" stroke="#2E194D" strokeWidth="1.4" />
            </motion.g>
          </g>
        )}

        {isCoding && (
          <g>
            <rect
              x="68"
              y="186"
              width="84"
              height="40"
              rx="8"
              fill="#211441"
              stroke="#E8D9FF"
              strokeWidth="2"
            />
            <rect x="74" y="191" width="72" height="24" rx="4" fill="#3B2378" />
            <circle cx="110" cy="203" r="4" fill="#FF686B" />
          </g>
        )}

        {isWriting && (
          <g>
            <path
              d="M66 196L108 188L154 196L146 226L108 220L74 226Z"
              fill="#FFF9FC"
              stroke="#3B1A7A"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="108" y1="189" x2="108" y2="220" stroke="#762BEE" strokeWidth="1.5" />
            <line x1="78" y1="204" x2="100" y2="201" stroke="#CBB9EC" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="116" y1="201" x2="138" y2="204" stroke="#CBB9EC" strokeWidth="1.6" strokeLinecap="round" />
            <motion.g
              animate={allowMotion ? { x: [0, 3, -2, 2, 0], y: [0, 1.5, 0, -1, 0] } : {}}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="129" cy="197" r="7" fill="#FFE6DD" stroke="#2E194D" strokeWidth="1.3" />
              <line x1="126" y1="200" x2="141" y2="185" stroke="#FF686B" strokeWidth="2.8" strokeLinecap="round" />
            </motion.g>
          </g>
        )}
      </motion.svg>
    </Wrapper>
  );
}
