import { WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BloomLogo } from '../components/botanical/BotanicalIllustrations';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { Button } from '../components/ui/Button';

export function OfflinePage() {
  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="max-w-md rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-8 shadow-[var(--shadow-editorial)] space-y-5">
        <div className="flex justify-center">
          <BloomLogo size="md" />
        </div>
        <div className="flex justify-center">
          <AnimeCompanion state="sleeping" size="md" />
        </div>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--coral-soft)] px-3 py-1 text-xs font-semibold text-[var(--coral-deep)]">
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline</span>
          </div>
          <h1 className="font-editorial text-2xl font-bold text-[var(--text-strong)]">
            Taking a quiet breather
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Reconnect to sync your habits, schedule, focus logs, and diary pages.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button variant="primary" onClick={() => window.location.reload()}>
            Try again
          </Button>
          <Link to="/">
            <Button variant="secondary" className="w-full sm:w-auto">
              Return home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
