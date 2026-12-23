import { useEffect, useState } from 'react';
import { Headphones, Music2, Pause, Play, Radio } from 'lucide-react';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { CompactMusicPlayer } from '../components/music/CompactMusicPlayer';
import { Card } from '../components/ui/Card';
import { WallpaperStage } from '../components/wallpaper/WallpaperStage';
import { useApp } from '../contexts/AppContext';
import {
  ambientMusicEngine,
  BLOOM_AMBIENT_TRACKS,
  externalMusicAdapter,
} from '../services/integrations/musicService';
import { getWallpaperById } from '../services/wallpaperCatalog';
import { cn } from '../utils/cn';

export function MusicPage() {
  const { profile, companionProgression } = useApp();
  const [snapshot, setSnapshot] = useState(() => ambientMusicEngine.getSnapshot());

  useEffect(() => {
    return ambientMusicEngine.subscribe(() => {
      setSnapshot(ambientMusicEngine.getSnapshot());
    });
  }, []);

  const selectTrackByIndex = (targetIdx: number) => {
    const steps =
      (targetIdx - snapshot.trackIndex + BLOOM_AMBIENT_TRACKS.length) %
      BLOOM_AMBIENT_TRACKS.length;
    for (let i = 0; i < steps; i += 1) {
      ambientMusicEngine.nextTrack();
    }
    if (!snapshot.isPlaying) {
      ambientMusicEngine.play();
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <WallpaperStage
        preferences={profile.wallpaper}
        context="home"
        className="rounded-3xl shadow-[var(--shadow-editorial)] p-5 sm:p-8"
      >
        <div className="flex flex-col md:flex-row items-center justify-between gap-5 text-[#FFF9FC]">
          <div className="space-y-3 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#211441]/75 px-3 py-1 text-xs font-bold text-[#E8D9FF]">
              <Headphones className="h-3.5 w-3.5 text-[#FF686B]" />
              <span>Study Soundscapes</span>
            </span>
            <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[#FFF9FC]">
              Now playing: {snapshot.track.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#E8D9FF]">
              {snapshot.track.moodLabel} · Distraction-free ambient study soundscapes built into Bloom.
            </p>
            <CompactMusicPlayer variant="overlay" className="max-w-md" />
          </div>

          {profile.companion.visible && (
            <AnimeCompanion
              state={snapshot.isPlaying ? 'listening' : 'idle'}
              name={profile.companionName}
              outfitId={companionProgression.currentOutfitId}
              animationsEnabled={profile.animationsEnabled}
              size="lg"
            />
          )}
        </div>
      </WallpaperStage>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BLOOM_AMBIENT_TRACKS.map((track, idx) => {
            const active = snapshot.track.id === track.id;
            const artUrl =
              getWallpaperById(track.themeHint)?.imageUrl ?? '/wallpapers/sunset-dreams.jpg';

            return (
              <button
                key={track.id}
                type="button"
                onClick={() =>
                  active ? ambientMusicEngine.togglePlay() : selectTrackByIndex(idx)
                }
                className={cn(
                  'bloom-surface rounded-3xl p-4 flex items-center gap-3.5 text-left transition-all cursor-pointer',
                  active && 'ring-2 ring-[#762BEE]'
                )}
              >
                <img
                  src={artUrl}
                  alt=""
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[var(--text-strong)] truncate">
                    {track.title}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {track.moodLabel} · {track.bpm} BPM
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#762BEE] text-[#FFF9FC]">
                  {active && snapshot.isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[0.5px]" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <Card padding="md" className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#762BEE] font-bold text-sm">
              <Radio className="h-4 w-4" />
              <span>Personal Playlists &amp; History</span>
            </div>
            <span className="rounded-full bg-[var(--lavender-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--violet-deep)]">
              {externalMusicAdapter.isConnected ? 'Connected' : 'Coming soon'}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {externalMusicAdapter.isConnected
              ? 'Your personal music playlists and listening history sync here without interrupting your focus.'
              : 'Personal streaming playlists and listening history will be available in a future update without third-party ads.'}
          </p>
          <div className="rounded-2xl bg-[var(--bg-subtle)]/55 p-3 flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
            <Music2 className="h-4 w-4 text-[#FF686B]" />
            <span>Built-in ambient audio works offline automatically.</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
