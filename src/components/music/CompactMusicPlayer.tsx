import { useEffect, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { ambientMusicEngine } from '../../services/integrations/musicService';
import { getWallpaperById } from '../../services/wallpaperCatalog';
import { cn } from '../../utils/cn';

interface CompactMusicPlayerProps {
  variant?: 'card' | 'overlay';
  className?: string;
}

export function CompactMusicPlayer({
  variant = 'card',
  className,
}: CompactMusicPlayerProps) {
  const [snapshot, setSnapshot] = useState(() => ambientMusicEngine.getSnapshot());

  useEffect(() => {
    return ambientMusicEngine.subscribe(() => {
      setSnapshot(ambientMusicEngine.getSnapshot());
    });
  }, []);

  const { track, isPlaying, elapsedSec } = snapshot;
  const artUrl =
    getWallpaperById(track.themeHint)?.imageUrl ?? '/wallpapers/sunset-dreams.jpg';
  const progressPct = Math.min(100, Math.round((elapsedSec / track.durationSec) * 100));

  const formatDuration = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const isOverlay = variant === 'overlay';

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors min-w-0',
        isOverlay
          ? 'bg-[#211441]/80 border border-[#E8D9FF]/20 text-[#FFF9FC] backdrop-blur-md shadow-lg'
          : 'bloom-surface',
        className
      )}
    >
      <img
        src={artUrl}
        alt=""
        className="h-11 w-11 shrink-0 rounded-xl object-cover border border-[#E8D9FF]/30"
      />

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <p
            className={cn(
              'truncate text-xs sm:text-sm font-semibold',
              isOverlay ? 'text-[#FFF9FC]' : 'text-[var(--text-strong)]'
            )}
          >
            {track.title}
          </p>
          <span
            className={cn(
              'shrink-0 text-[10px] tabular-nums',
              isOverlay ? 'text-[#E8D9FF]/80' : 'text-[var(--text-muted)]'
            )}
          >
            {formatDuration(elapsedSec)}
          </span>
        </div>

        <div
          className={cn(
            'h-1.5 w-full rounded-full overflow-hidden',
            isOverlay ? 'bg-[#FFF9FC]/18' : 'bg-[var(--lavender-soft)]'
          )}
        >
          <div
            className="h-full rounded-full bg-[#762BEE] transition-all duration-500"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => ambientMusicEngine.prevTrack()}
          aria-label="Previous ambient track"
          className={cn(
            'rounded-xl p-1.5 transition-colors cursor-pointer',
            isOverlay
              ? 'text-[#E8D9FF] hover:bg-[#FFF9FC]/12'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)]'
          )}
        >
          <SkipBack className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => ambientMusicEngine.togglePlay()}
          aria-label={isPlaying ? 'Pause ambient sound' : 'Play ambient sound'}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#762BEE] text-[#FFF9FC] shadow-sm hover:bg-[#6220CB] active:scale-95 transition-all cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => ambientMusicEngine.nextTrack()}
          aria-label="Next ambient track"
          className={cn(
            'rounded-xl p-1.5 transition-colors cursor-pointer',
            isOverlay
              ? 'text-[#E8D9FF] hover:bg-[#FFF9FC]/12'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)]'
          )}
        >
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
