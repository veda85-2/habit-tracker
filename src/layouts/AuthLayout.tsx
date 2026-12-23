import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BloomLogo } from '../components/botanical/BotanicalIllustrations';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { OfflineBanner } from '../components/pwa/OfflineBanner';
import { ToastContainer } from '../components/ui/ToastContainer';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col">
      <OfflineBanner />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Atmospheric Anime Panel */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between bg-[#160D30] p-10 overflow-hidden text-[#FFF9FC]">
          <img
            src="/wallpapers/midnight-galaxy.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#160D30] via-[#211441]/55 to-[#160D30]/75" />

          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" aria-label="Return to Bloom landing page">
              <BloomLogo size="lg" inverted />
            </Link>
          </div>

          <div className="relative z-10 flex flex-col items-start gap-4 max-w-md">
            <AnimeCompanion state="waving" size="lg" />
            <div className="space-y-2.5">
              <span className="inline-block rounded-full bg-[#762BEE]/75 px-3 py-1 text-xs font-semibold text-[#FFF9FC] backdrop-blur-xs">
                Small steps. Meaningful growth.
              </span>
              <h2 className="font-editorial text-3xl font-extrabold leading-tight text-[#FFF9FC]">
                Step into your calm, animated productivity world.
              </h2>
              <p className="text-sm leading-relaxed text-[#E8D9FF]">
                Focus timers, immersive skies, gentle daily check-ins, and private reflections — all in one cozy companion space.
              </p>
            </div>
          </div>

          <p className="relative z-10 text-xs text-[#E8D9FF]/75">
            Bloom Personal Companion · Web &amp; Mobile
          </p>
        </div>

        {/* Right Form Container */}
        <div className="lg:col-span-7 flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-14">
          <div className="mx-auto w-full max-w-md space-y-6">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-strong)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back home</span>
              </Link>
              <div className="lg:hidden">
                <BloomLogo size="sm" />
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-[var(--shadow-editorial)]">
              <div className="mb-6 space-y-1.5">
                <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[var(--text-strong)]">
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
