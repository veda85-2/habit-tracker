import type { SVGProps } from 'react';
import { cn } from '../../utils/cn';

/**
 * Bloom five-petal flower emblem matching the Electric Violet / Soft White identity.
 */
export function BotanicalMark({
  className,
  inverted = false,
  ...props
}: SVGProps<SVGSVGElement> & { inverted?: boolean }) {
  const petalFill = inverted ? '#FFF9FC' : '#762BEE';
  const coreFill = inverted ? '#762BEE' : '#FF686B';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-8 w-8 shrink-0', className)}
      aria-hidden="true"
      {...props}
    >
      {/* Five rounded anime blossom petals around a soft center */}
      <g fill={petalFill}>
        <ellipse cx="20" cy="10.2" rx="4.7" ry="6.7" />
        <ellipse cx="29.3" cy="16.9" rx="4.7" ry="6.7" transform="rotate(72 29.3 16.9)" />
        <ellipse cx="25.8" cy="27.8" rx="4.7" ry="6.7" transform="rotate(144 25.8 27.8)" />
        <ellipse cx="14.2" cy="27.8" rx="4.7" ry="6.7" transform="rotate(-144 14.2 27.8)" />
        <ellipse cx="10.7" cy="16.9" rx="4.7" ry="6.7" transform="rotate(-72 10.7 16.9)" />
      </g>
      <circle cx="20" cy="20" r="3.6" fill={coreFill} />
      <circle cx="20" cy="20" r="1.4" fill="#FFF9FC" fillOpacity="0.9" />
    </svg>
  );
}

export function BloomLogo({
  collapsed = false,
  size = 'md',
  inverted = false,
  className,
}: {
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  className?: string;
}) {
  const textClass =
    size === 'lg'
      ? 'text-2xl sm:text-[26px]'
      : size === 'sm'
        ? 'text-lg'
        : 'text-xl';

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <BotanicalMark
        inverted={inverted}
        className={size === 'lg' ? 'h-9 w-9' : size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'}
      />
      {!collapsed && (
        <span
          className={cn(
            'font-editorial font-bold tracking-tight',
            inverted ? 'text-[#FFF9FC]' : 'text-[var(--text-strong)]',
            textClass
          )}
        >
          Bloom
        </span>
      )}
    </span>
  );
}

/** Light decorative violet sparkle cluster preserved as compatibility export. */
export function BotanicalSprig({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('pointer-events-none select-none', className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M52 24L56 38L70 42L56 46L52 60L48 46L34 42L48 38L52 24Z"
        fill="#E8D9FF"
        fillOpacity="0.45"
      />
      <path
        d="M128 66L131 76L141 79L131 82L128 92L125 82L115 79L125 76L128 66Z"
        fill="#FF686B"
        fillOpacity="0.42"
      />
      <circle cx="94" cy="36" r="4" fill="#762BEE" fillOpacity="0.35" />
    </svg>
  );
}

export function BotanicalPressedFloral({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('pointer-events-none select-none', className)}
      aria-hidden="true"
      {...props}
    >
      <circle cx="80" cy="80" r="56" stroke="#E8D9FF" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="5 7" />
      <circle cx="80" cy="80" r="32" fill="#762BEE" fillOpacity="0.14" />
    </svg>
  );
}
