import type { SVGProps } from 'react';
import { cn } from '../../utils/cn';

export function BotanicalMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-8 w-8', className)}
      aria-hidden="true"
      {...props}
    >
      <circle cx="20" cy="20" r="18.5" fill="var(--sage-soft)" stroke="var(--border-warm)" />
      {/* Stem */}
      <path
        d="M20 31C20 24.5 20 18.5 20 11.5"
        stroke="var(--sage-deep)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Left leaf */}
      <path
        d="M20 24C14.8 24 12.2 20.4 12.5 16.5C16.5 16.5 19.6 19.2 20 24Z"
        fill="var(--sage)"
        fillOpacity="0.65"
        stroke="var(--sage-deep)"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Right leaf */}
      <path
        d="M20 19.5C25.2 19.5 27.6 16.2 27.3 12.4C23.5 12.5 20.5 15 20 19.5Z"
        fill="var(--rose)"
        fillOpacity="0.7"
        stroke="var(--rose-deep)"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Top bud */}
      <circle cx="20" cy="10.5" r="2.1" fill="var(--rose)" stroke="var(--rose-deep)" strokeWidth="1.2" />
    </svg>
  );
}

export function BloomLogo({
  collapsed = false,
  size = 'md',
  className,
}: {
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const textClass =
    size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : size === 'sm'
        ? 'text-lg'
        : 'text-xl';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <BotanicalMark className={size === 'lg' ? 'h-10 w-10' : size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'} />
      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-editorial font-semibold tracking-tight text-[var(--text-strong)]',
              textClass
            )}
          >
            Bloom
          </span>
        </span>
      )}
    </span>
  );
}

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
        d="M28 126C56 96 92 64 148 24"
        stroke="#8C9B85"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M64 91C50 82 44 68 48 56C62 59 71 72 64 91Z"
        fill="#A8B5A2"
        fillOpacity="0.28"
        stroke="#7D8E76"
        strokeWidth="1.2"
      />
      <path
        d="M86 73C102 74 114 84 116 97C102 98 90 88 86 73Z"
        fill="#DDB7B1"
        fillOpacity="0.32"
        stroke="#A46B63"
        strokeWidth="1.2"
      />
      <path
        d="M104 57C92 48 89 35 94 25C106 28 112 41 104 57Z"
        fill="#A8B5A2"
        fillOpacity="0.24"
        stroke="#7D8E76"
        strokeWidth="1.2"
      />
      <path
        d="M126 40C139 41 149 48 152 60C140 61 130 52 126 40Z"
        fill="#D8D0E4"
        fillOpacity="0.4"
        stroke="#7E7093"
        strokeWidth="1.2"
      />
      <circle cx="152" cy="21" r="4" fill="#DDB7B1" fillOpacity="0.7" />
      <circle cx="141" cy="18" r="2.2" fill="#A8B5A2" fillOpacity="0.65" />
    </svg>
  );
}

export function BotanicalPressedFloral({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('pointer-events-none select-none', className)}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M60 105C60 75 61 52 60 32"
        stroke="#889882"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M60 80C44 76 37 64 41 53C52 55 59 65 60 80Z"
        fill="#A8B5A2"
        fillOpacity="0.28"
        stroke="#73846C"
        strokeWidth="1.2"
      />
      <path
        d="M60 68C76 64 83 52 79 42C68 43 61 54 60 68Z"
        fill="#A8B5A2"
        fillOpacity="0.22"
        stroke="#73846C"
        strokeWidth="1.2"
      />
      {/* Blossom petals */}
      <ellipse cx="60" cy="22" rx="6" ry="10" fill="#DDB7B1" fillOpacity="0.45" />
      <ellipse
        cx="49"
        cy="28"
        rx="6"
        ry="10"
        transform="rotate(-55 49 28)"
        fill="#DDB7B1"
        fillOpacity="0.45"
      />
      <ellipse
        cx="71"
        cy="28"
        rx="6"
        ry="10"
        transform="rotate(55 71 28)"
        fill="#DDB7B1"
        fillOpacity="0.45"
      />
      <ellipse
        cx="52"
        cy="39"
        rx="5.5"
        ry="9.5"
        transform="rotate(-125 52 39)"
        fill="#D8D0E4"
        fillOpacity="0.5"
      />
      <ellipse
        cx="68"
        cy="39"
        rx="5.5"
        ry="9.5"
        transform="rotate(125 68 39)"
        fill="#D8D0E4"
        fillOpacity="0.5"
      />
      <circle cx="60" cy="32" r="4.5" fill="#E8DED1" stroke="#856845" strokeWidth="1.1" />
    </svg>
  );
}
