import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-[#E5C9C4] bg-[var(--rose-soft)] px-4 py-2 text-xs font-medium text-[var(--rose-deep)]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        You are currently offline. Static Bloom views remain available; cloud sync resumes when connected.
      </span>
    </div>
  );
}
