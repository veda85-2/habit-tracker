import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BloomLogo,
  BotanicalPressedFloral,
  BotanicalSprig,
} from '../components/botanical/BotanicalIllustrations';
import { OfflineBanner } from '../components/pwa/OfflineBanner';
import { ToastContainer } from '../components/ui/ToastContainer';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] paper-grain flex flex-col">
      <OfflineBanner />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left editorial botanical panel */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between border-r border-[var(--border-warm)] bg-[var(--bg-subtle)]/70 p-10 overflow-hidden">
          <BotanicalSprig className="absolute -right-8 top-12 h-52 w-64 opacity-50" />
          <BotanicalPressedFloral className="absolute left-8 bottom-24 h-44 w-44 opacity-60" />

          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" aria-label="Return to Bloom landing page">
              <BloomLogo size="lg" />
            </Link>
          </div>

          <div className="relative z-10 max-w-md space-y-4">
            <p className="font-[family-name:var(--font-hand)] text-2xl text-[var(--sage-deep)]">
              Small steps. Meaningful growth.
            </p>
            <h2 className="font-editorial text-3xl font-semibold leading-snug text-[var(--text-strong)]">
              A quiet paper-like sanctuary for your daily habits and reflections.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Designed for calm consistency—never harsh streak anxiety or cluttered metrics.
            </p>
          </div>

          <p className="relative z-10 text-xs text-[var(--text-muted)]">
            Phase 1 UI prepared for Supabase authentication · Interactive Demo Mode available
          </p>
        </div>

        {/* Right form container */}
        <div className="lg:col-span-7 flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-14">
          <div className="mx-auto w-full max-w-md space-y-6">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-strong)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to home</span>
              </Link>
              <div className="lg:hidden">
                <BloomLogo size="sm" />
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-[var(--shadow-editorial)]">
              <div className="mb-6 space-y-1.5">
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
                  {title}
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>

      <ToastContainer />
    </div>
  );
}
