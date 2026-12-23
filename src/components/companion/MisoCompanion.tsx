import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/useReducedMotion';
import type { CompanionState } from '../../types';
import { cn } from '../../utils/cn';

interface MisoCompanionProps {
  state: CompanionState;
  name?: string;
  animationsEnabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
}

/**
 * Original hand-drawn illustrated bunny companion ("Miso").
 * Uses layered SVG elements driven by CompanionState and respects reduced-motion preferences.
 */
export function MisoCompanion({
  state,
  name = 'Miso',
  animationsEnabled = true,
  size = 'md',
  onClick,
  className,
}: MisoCompanionProps) {
  const osReducedMotion = usePrefersReducedMotion();
  const allowMotion = animationsEnabled && !osReducedMotion;

  const [isBlinking, setIsBlinking] = useState(false);
  const [earTwitch, setEarTwitch] = useState(false);

  // Periodic natural eye blinking & subtle ear movement while awake
  useEffect(() => {
    if (!allowMotion) return;
    if (state === 'sleeping' || state === 'flower-celebration' || state === 'happy-jump') {
      return;
    }

    const blinkInterval = window.setInterval(() => {
      setIsBlinking(true);
      window.setTimeout(() => setIsBlinking(false), 150);
    }, 4200);

    const earInterval = window.setInterval(() => {
      setEarTwitch(true);
      window.setTimeout(() => setEarTwitch(false), 550);
    }, 6800);

    return () => {
      window.clearInterval(blinkInterval);
      window.clearInterval(earInterval);
    };
  }, [allowMotion, state]);

  const sizeClass =
    size === 'lg'
      ? 'h-32 w-32 sm:h-36 sm:w-36'
      : size === 'sm'
        ? 'h-20 w-20'
        : 'h-24 w-24 sm:h-28 sm:w-28';

  const isClosedEyes = state === 'sleeping' || state === 'blinking' || isBlinking;
  const isHappyCrescentEyes =
    state === 'happy-jump' || state === 'flower-celebration' || state === 'playful';
  const isSleepyEyes = state === 'sleepy';
  const isReading = state === 'reading';

  // Body container animation variants
  const bodyAnimate = !allowMotion
    ? {}
    : state === 'happy-jump'
      ? { y: [0, -10, 0, -6, 0], scaleY: [1, 1.03, 0.97, 1.02, 1] }
      : state === 'playful'
        ? { rotate: [0, -4, 4, -2, 0], y: [0, -5, 0] }
        : state === 'flower-celebration'
          ? { y: [0, -4, 0], scale: [1, 1.02, 1] }
          : state === 'sleeping'
            ? { y: [2, 3.5, 2], scaleY: [0.97, 0.99, 0.97] }
            : { y: [0, -2, 0], scaleY: [1, 1.015, 1] };

  const bodyTransition =
    state === 'happy-jump' || state === 'playful'
      ? { duration: 0.75, ease: 'easeOut' as const }
      : {
          duration: state === 'sleeping' ? 4.2 : 3.4,
          repeat: Infinity,
          ease: 'easeInOut' as const,
        };

  const leftEarRotate = !allowMotion
    ? state === 'sleepy' || state === 'sleeping'
      ? -14
      : 0
    : state === 'ear-wiggle' || earTwitch || state === 'playful'
      ? [0, -10, 4, -6, 0]
      : state === 'sleepy' || state === 'sleeping'
        ? -14
        : state === 'happy-jump'
          ? [-2, -8, -2]
          : [0, -2.5, 0];

  const rightEarRotate = !allowMotion
    ? state === 'sleepy' || state === 'sleeping'
      ? 14
      : 0
    : state === 'ear-wiggle' || earTwitch || state === 'playful'
      ? [0, 8, -3, 6, 0]
      : state === 'sleepy' || state === 'sleeping'
        ? 14
        : state === 'happy-jump'
          ? [2, 8, 2]
          : [0, 2.5, 0];

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      {...(onClick
        ? {
            type: 'button' as const,
            onClick,
            'aria-label': `Interact with ${name} (${state})`,
          }
        : {
            role: 'img' as const,
            'aria-label': `${name} companion (${state})`,
          })}
      className={cn(
        'relative inline-flex items-center justify-center rounded-full select-none focus-visible:outline-2 focus-visible:outline-[var(--sage-deep)]',
        onClick && 'cursor-pointer transition-transform active:scale-95',
        sizeClass,
        className
      )}
    >
      <svg
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full overflow-visible"
      >
        {/* Subtle ground shadow */}
        <ellipse
          cx="70"
          cy="122"
          rx={state === 'sleeping' ? 36 : 30}
          ry="5.5"
          fill="#6A574B"
          fillOpacity="0.12"
        />

        {/* Flower celebration floating petals */}
        {state === 'flower-celebration' && (
          <motion.g
            initial={allowMotion ? { opacity: 0, y: 6 } : { opacity: 1 }}
            animate={
              allowMotion
                ? { opacity: [0.7, 1, 0.7], y: [-2, -7, -2] }
                : { opacity: 1 }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <circle cx="24" cy="40" r="3" fill="#DDB7B1" />
            <circle cx="116" cy="36" r="2.8" fill="#A8B5A2" />
            <path
              d="M112 60C116 57 120 59 120 63C116 65 113 63 112 60Z"
              fill="#A8B5A2"
              fillOpacity="0.85"
            />
            <path
              d="M22 68C25 65 29 66 29 70C25 72 22 70 22 68Z"
              fill="#DDB7B1"
              fillOpacity="0.85"
            />
          </motion.g>
        )}

        {/* Sleeping Zzz hand-drawn wisps */}
        {state === 'sleeping' && (
          <motion.g
            animate={
              allowMotion
                ? { opacity: [0.35, 0.9, 0.35], y: [0, -6, 0] }
                : { opacity: 0.75 }
            }
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M104 42H112L104 50H112"
              stroke="#8E7E73"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M115 29H121L115 35H121"
              stroke="#8E7E73"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.g>
        )}

        {/* Playful little heart/sparkle */}
        {state === 'playful' && (
          <motion.path
            d="M108 38C108 35.5 111.5 34.5 113 37C114.5 34.5 118 35.5 118 38C118 41.5 113 44.5 113 44.5C113 44.5 108 41.5 108 38Z"
            fill="#DDB7B1"
            stroke="#965A52"
            strokeWidth="1.2"
            initial={allowMotion ? { scale: 0.6, opacity: 0 } : {}}
            animate={allowMotion ? { scale: [0.9, 1.15, 1], opacity: 1 } : {}}
            transition={{ duration: 0.45 }}
          />
        )}

        {/* Main animated bunny body group */}
        <motion.g
          style={{ originX: '70px', originY: '115px' }}
          animate={bodyAnimate}
          transition={bodyTransition}
        >
          {/* Left Ear */}
          <motion.g
            style={{ originX: '54px', originY: '54px' }}
            animate={{ rotate: leftEarRotate }}
            transition={{ duration: 0.8, repeat: state === 'idle' ? Infinity : 0, repeatDelay: 3 }}
          >
            <path
              d="M52 54C44 37 44 19 52 17C59 15 64 33 61 52"
              fill="#FBF6EC"
              stroke="#6A574B"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M52 46C48 35 48 24 53 23C56 22 58 33 56 46"
              fill="#F2D4CF"
              fillOpacity="0.85"
            />
          </motion.g>

          {/* Right Ear */}
          <motion.g
            style={{ originX: '86px', originY: '54px' }}
            animate={{ rotate: rightEarRotate }}
            transition={{ duration: 0.8, repeat: state === 'idle' ? Infinity : 0, repeatDelay: 3 }}
          >
            <path
              d="M79 52C76 33 81 15 88 17C96 19 96 37 88 54"
              fill="#FBF6EC"
              stroke="#6A574B"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M84 46C82 33 84 22 87 23C92 24 92 35 88 46"
              fill="#F2D4CF"
              fillOpacity="0.85"
            />
          </motion.g>

          {/* Tiny Green Leaf Accessory tucked near right ear */}
          <g transform="translate(87, 46) rotate(12)">
            <path
              d="M0 7C0 2.5 3.5 0 8.5 0.5C8 5.2 4.5 7.5 0 7Z"
              fill="#A8B5A2"
              stroke="#55664F"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M0 7C-4 5 -6 1.5 -4.5 -2C-1 -1 0.5 2.5 0 7Z"
              fill="#C3D0BD"
              stroke="#55664F"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </g>

          {/* Torso / Cozy Bunny Body */}
          <path
            d="M42 96C41 79 52 72 70 72C88 72 99 79 98 96C98 111 88 119 70 119C52 119 42 111 42 96Z"
            fill="#F9F2E4"
            stroke="#6A574B"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Soft cream belly patch */}
          <ellipse cx="70" cy="99" rx="16" ry="13" fill="#FFFDF9" fillOpacity="0.75" />

          {/* Small rounded bottom feet */}
          <ellipse
            cx="54"
            cy="117"
            rx="8.5"
            ry="4.8"
            fill="#FBF6EC"
            stroke="#6A574B"
            strokeWidth="1.8"
          />
          <ellipse
            cx="86"
            cy="117"
            rx="8.5"
            ry="4.8"
            fill="#FBF6EC"
            stroke="#6A574B"
            strokeWidth="1.8"
          />

          {/* Head */}
          <ellipse
            cx="70"
            cy="64"
            rx="28"
            ry="23.5"
            fill="#FBF6EC"
            stroke="#6A574B"
            strokeWidth="1.9"
          />

          {/* Soft Pink Cheeks */}
          <motion.ellipse
            cx="51"
            cy="69"
            rx="5.4"
            ry="3.4"
            fill="#E6B2AC"
            animate={
              allowMotion && (state === 'playful' || state === 'flower-celebration')
                ? { fillOpacity: [0.65, 0.95, 0.65] }
                : { fillOpacity: 0.72 }
            }
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <motion.ellipse
            cx="89"
            cy="69"
            rx="5.4"
            ry="3.4"
            fill="#E6B2AC"
            animate={
              allowMotion && (state === 'playful' || state === 'flower-celebration')
                ? { fillOpacity: [0.65, 0.95, 0.65] }
                : { fillOpacity: 0.72 }
            }
            transition={{ duration: 1.5, repeat: Infinity }}
          />

          {/* Expressive Eyes */}
          {isClosedEyes ? (
            <g>
              <path
                d="M55 63.5C57 66 60.5 66 62.5 63.5"
                stroke="#4B3C33"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M77.5 63.5C79.5 66 83 66 85 63.5"
                stroke="#4B3C33"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          ) : isHappyCrescentEyes ? (
            <g>
              <path
                d="M55 64C57 60.5 60.5 60.5 62.5 64"
                stroke="#4B3C33"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M77.5 64C79.5 60.5 83 60.5 85 64"
                stroke="#4B3C33"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          ) : isSleepyEyes ? (
            <g>
              <path
                d="M55 62.5H62.5"
                stroke="#4B3C33"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M56 63.5C56.5 65.5 61 65.5 61.5 63.5"
                fill="#4B3C33"
              />
              <path
                d="M77.5 62.5H85"
                stroke="#4B3C33"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M78.5 63.5C79 65.5 83.5 65.5 84 63.5"
                fill="#4B3C33"
              />
            </g>
          ) : (
            <g>
              <ellipse
                cx="59"
                cy={isReading ? 64.5 : 62.5}
                rx="2.6"
                ry="3.1"
                fill="#4B3C33"
              />
              <circle cx="58.1" cy={isReading ? 63.4 : 61.3} r="0.95" fill="#FFFDF9" />
              <ellipse
                cx="81"
                cy={isReading ? 64.5 : 62.5}
                rx="2.6"
                ry="3.1"
                fill="#4B3C33"
              />
              <circle cx="80.1" cy={isReading ? 63.4 : 61.3} r="0.95" fill="#FFFDF9" />
            </g>
          )}

          {/* Tiny soft pink nose + gentle mouth */}
          <ellipse cx="70" cy="68.5" rx="2.3" ry="1.6" fill="#C98D87" />
          {state === 'encouraging' ? (
            <path
              d="M66.8 72.2C68.2 73.6 71.8 73.6 73.2 72.2"
              stroke="#6A574B"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M66.5 71.8C68 73.3 69.8 72.8 70 71.2C70.2 72.8 72 73.3 73.5 71.8"
              stroke="#6A574B"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Reading Notebook during Focus Mode */}
          {isReading && (
            <g transform="translate(47, 83)">
              <path
                d="M3 4C10 2 18 3 23 6C28 3 36 2 43 4V23C36 21 28 22 23 25C18 22 10 21 3 23V4Z"
                fill="#FFFDF9"
                stroke="#6A574B"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <line x1="23" y1="6" x2="23" y2="25" stroke="#C5B5A6" strokeWidth="1.3" />
              <line x1="8" y1="10" x2="18" y2="11" stroke="#A8B5A2" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="8" y1="15" x2="17" y2="16" stroke="#DDB7B1" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="28" y1="11" x2="38" y2="10" stroke="#A8B5A2" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="28" y1="16" x2="37" y2="15" stroke="#E8DED1" strokeWidth="1.3" strokeLinecap="round" />
            </g>
          )}

          {/* Left Paw (waves when state === 'waving', lifts when happy) */}
          <motion.g
            style={{ originX: '49px', originY: '88px' }}
            animate={
              !allowMotion
                ? {}
                : state === 'waving'
                  ? { rotate: [0, -34, 10, -30, 0] }
                  : state === 'happy-jump'
                    ? { rotate: [0, -24, 0] }
                    : {}
            }
            transition={{
              duration: state === 'waving' ? 1.1 : 0.7,
              repeat: state === 'waving' ? 2 : 0,
              ease: 'easeInOut',
            }}
          >
            <ellipse
              cx={isReading ? 48 : 49}
              cy={isReading ? 91 : 91}
              rx="6.2"
              ry="4.8"
              transform={state === 'waving' ? 'rotate(-28 49 91)' : 'rotate(18 49 91)'}
              fill="#FBF6EC"
              stroke="#6A574B"
              strokeWidth="1.8"
            />
          </motion.g>

          {/* Right Paw (holds flower during celebration!) */}
          <motion.g
            style={{ originX: '91px', originY: '88px' }}
            animate={
              !allowMotion
                ? {}
                : state === 'happy-jump'
                  ? { rotate: [0, 24, 0] }
                  : state === 'flower-celebration'
                    ? { rotate: [0, -8, 0] }
                    : {}
            }
            transition={{ duration: 1.8, repeat: state === 'flower-celebration' ? Infinity : 0 }}
          >
            {state === 'flower-celebration' && (
              <g transform="translate(94, 65)">
                <line
                  x1="3"
                  y1="25"
                  x2="5"
                  y2="8"
                  stroke="#55664F"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
                <circle cx="5" cy="4" r="2.8" fill="#DDB7B1" />
                <circle cx="9" cy="7" r="2.8" fill="#DDB7B1" />
                <circle cx="1" cy="7" r="2.8" fill="#DDB7B1" />
                <circle cx="5" cy="10" r="2.8" fill="#DDB7B1" />
                <circle cx="5" cy="7" r="2.2" fill="#E8DED1" stroke="#856845" strokeWidth="0.9" />
              </g>
            )}
            <ellipse
              cx={isReading ? 92 : 91}
              cy={isReading ? 91 : 91}
              rx="6.2"
              ry="4.8"
              transform="rotate(-18 91 91)"
              fill="#FBF6EC"
              stroke="#6A574B"
              strokeWidth="1.8"
            />
          </motion.g>
        </motion.g>
      </svg>
    </Wrapper>
  );
}
