import { motion } from 'framer-motion';

interface CircularProgressProps {
  completed: number;
  total: number;
  percentage: number;
  size?: number;
  strokeWidth?: number;
  isFuture?: boolean;
}

export function CircularProgress({
  completed,
  total,
  percentage,
  size = 128,
  strokeWidth = 9,
  isFuture = false,
}: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        isFuture
          ? `${total} habits scheduled for this upcoming day`
          : `${completed} of ${total} habits completed (${clamped}%)`
      }
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-sand)"
          strokeWidth={strokeWidth}
        />
        {!isFuture && total > 0 && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={clamped === 100 ? 'var(--sage-deep)' : 'var(--sage)'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {isFuture ? (
          <>
            <span className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
              {total}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">scheduled</span>
          </>
        ) : (
          <>
            <span className="font-editorial text-2xl font-semibold text-[var(--text-strong)] leading-none">
              {clamped}%
            </span>
            <span className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
              {completed} of {total}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
