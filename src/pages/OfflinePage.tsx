import { WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BloomLogo, BotanicalPressedFloral } from '../components/botanical/BotanicalIllustrations';
import { Button } from '../components/ui/Button';

export function OfflinePage() {
  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] paper-grain flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="max-w-md rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-8 shadow-[var(--shadow-editorial)] space-y-5">
        <div className="flex justify-center">
          <BloomLogo size="md" />
        </div>
        <BotanicalPressedFloral className="mx-auto h-24 w-24 opacity-75" />
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rose-soft)] px-3 py-1 text-xs font-medium text-[var(--rose-deep)]">
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline mode</span>
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-[var(--text-strong)]">
            Pause gently while disconnected
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Bloom caches static application screens for quick loading without storing private user
            data in the service worker. Reconnect to sync or resume live actions.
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
