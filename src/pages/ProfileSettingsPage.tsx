import { useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  Check,
  Download,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { WallpaperSettingsSection } from '../components/personalization/WallpaperSettingsSection';
import { ReminderSettingsSection } from '../components/reminders/ReminderSettingsSection';
import { SecuritySettingsSection } from '../components/security/SecuritySettingsSection';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { InputField, TextAreaField } from '../components/ui/Input';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { applyAppUpdate, promptInstallApp, usePwa } from '../lib/pwa';
import { getNativePlatformCapabilities } from '../services/integrations/nativeBridge';
import { PROGRESSIVE_ROOM_THEMES } from '../services/roomProgression';
import { resolveDefaultRoomThemeForGender } from '../services/workspaceDefaults';
import type {
  CompanionPosition,
  DashboardVisibility,
  ProfileGender,
  ProgressiveRoomTheme,
  ReminderPersonality,
  ThemeId,
} from '../types';
import { cn } from '../utils/cn';

type SettingsTab = 'personalization' | 'wallpapers' | 'reminders' | 'security' | 'integrations';

const SETTINGS_TABS: { id: SettingsTab; label: string; icon: typeof Palette }[] = [
  { id: 'personalization', label: 'Profile & Companion', icon: User },
  { id: 'wallpapers', label: 'Wallpapers', icon: ImageIcon },
  { id: 'reminders', label: 'Reminders', icon: Bell },
  { id: 'security', label: 'Privacy & Account', icon: ShieldCheck },
  { id: 'integrations', label: 'Extensions', icon: Layers },
];

const THEMES: {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'violet',
    name: 'Electric Violet',
    description: 'Soft white studio surface with vibrant #762BEE glow.',
    swatches: ['#FFF9FC', '#762BEE', '#FF686B'],
  },
  {
    id: 'indigo',
    name: 'Deep Indigo Mist',
    description: 'Cool twilight lavender ink and violet contrast.',
    swatches: ['#F3F1FC', '#4E16AE', '#E8D9FF'],
  },
  {
    id: 'sunset',
    name: 'Sunset Coral',
    description: 'Warm twilight blush with vibrant violet & coral.',
    swatches: ['#FFF5F8', '#FF686B', '#762BEE'],
  },
];

const PERSONALITY_OPTIONS: { id: ReminderPersonality; label: string; desc: string }[] = [
  { id: 'gentle', label: 'Gentle', desc: 'Calm, unhurried check-ins' },
  { id: 'encouraging', label: 'Encouraging', desc: 'Warm cheerful support' },
  { id: 'focused', label: 'Focused', desc: 'Concise and direct' },
];

export function ProfileSettingsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    profile,
    roomProgression,
    updateProfile,
    updateCompanionSettings,
    setTheme,
    showToast,
    resetDemoWorkspace,
    clearWorkspaceToEmpty,
    triggerCompanionBurst,
  } = useApp();
  const { isDemoMode, supabaseConfigured, exitSession } = useAuth();
  const pwa = usePwa();

  const tabParam = searchParams.get('tab');
  const initialTab: SettingsTab =
    tabParam === 'wallpapers' ||
    tabParam === 'reminders' ||
    tabParam === 'security' ||
    tabParam === 'integrations'
      ? tabParam
      : 'personalization';

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [preferredName, setPreferredName] = useState(profile.preferredName);
  const [companionName, setCompanionName] = useState(profile.companionName);
  const [bio, setBio] = useState(profile.bio);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (
      tabParam === 'personalization' ||
      tabParam === 'wallpapers' ||
      tabParam === 'reminders' ||
      tabParam === 'security' ||
      tabParam === 'integrations'
    ) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Keep local draft synced when profile loads or demo workspace resets (FUNC-4)
  useEffect(() => {
    setPreferredName(profile.preferredName);
    setCompanionName(profile.companionName);
    setBio(profile.bio);
  }, [profile.preferredName, profile.companionName, profile.bio]);

  const nativeCaps = getNativePlatformCapabilities();

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!preferredName.trim()) {
      showToast({ title: 'Please enter a preferred name.', variant: 'rose' });
      return;
    }
    await updateProfile({
      preferredName: preferredName.trim(),
      companionName: companionName.trim() || 'Mira',
      bio: bio.trim(),
    });
    showToast({
      title: 'Profile & companion updated',
      variant: 'sage',
    });
  };

  const toggleDashboardItem = (key: keyof DashboardVisibility) => {
    void updateProfile({
      dashboardVisibility: {
        ...profile.dashboardVisibility,
        [key]: !profile.dashboardVisibility[key],
      },
    });
  };

  const handleLogout = async () => {
    await exitSession();
    navigate('/');
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="space-y-1">
        <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[var(--text-strong)]">
          Personalization &amp; Settings
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Shape {profile.companionName}, immersive wallpapers, reminders, and privacy locks.
        </p>
      </div>

      {/* Horizontal Settings Sub-Navigation */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex flex-wrap items-center gap-1.5"
      >
        {SETTINGS_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setSearchParams({ tab: t.id }, { replace: true });
              }}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer',
                active
                  ? 'bg-[#762BEE] text-[#FFF9FC] shadow-[0_8px_18px_-6px_rgba(118,43,238,0.55)]'
                  : 'bg-[var(--bg-card)] border border-[var(--border-warm)] text-[var(--text-secondary)] hover:text-[var(--text-strong)]'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Profile, Companion Customization & Surface Palette */}
      {activeTab === 'personalization' && (
        <div className="space-y-6">
          <Card padding="md" className="space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-4">
              <div className="flex items-center gap-2.5">
                <User className="h-4.5 w-4.5 text-[#762BEE]" />
                <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
                  You &amp; your companion
                </h2>
              </div>
              {profile.companion.visible && (
                <AnimeCompanion
                  state="waving"
                  name={companionName || 'Mira'}
                  animationsEnabled={profile.animationsEnabled}
                  size="sm"
                  onClick={() => triggerCompanionBurst('playful')}
                />
              )}
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="Preferred name"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                />
                <InputField
                  label="Companion name"
                  value={companionName}
                  onChange={(e) => setCompanionName(e.target.value)}
                  placeholder="Mira"
                />
              </div>

              <InputField
                label="Account email"
                value={profile.email}
                disabled
                hint={isDemoMode ? 'Local preview workspace' : undefined}
              />

              <TextAreaField
                label="Personal intention note"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
              />

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="sm">
                  Save profile
                </Button>
              </div>
            </form>

            {/* Progressive My Room Theme & Profile Sanctuary */}
            <div className="border-t border-[var(--border-warm)] pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
                    My Room sanctuary &amp; companion
                  </span>
                  <p className="text-xs text-[var(--text-muted)]">
                    Switch rooms anytime without losing your unlocked stage (Stage {roomProgression.unlockedStage} · {roomProgression.successfulDays} successful days).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'female', label: 'Female', hint: 'Pairs Floral sanctuary' },
                    { id: 'male', label: 'Male', hint: 'Pairs Astronomy sanctuary' },
                    { id: 'unspecified', label: 'Unspecified', hint: 'Keep custom choice' },
                  ] as Array<{ id: ProfileGender; label: string; hint: string }>
                ).map((opt) => {
                  const selected = profile.profileGender === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        const nextTheme =
                          opt.id === 'unspecified'
                            ? profile.roomTheme
                            : resolveDefaultRoomThemeForGender(opt.id);
                        void updateProfile({
                          profileGender: opt.id,
                          roomTheme: nextTheme,
                        });
                        showToast({
                          title: `Updated room preference`,
                          description: PROGRESSIVE_ROOM_THEMES[nextTheme].name,
                          variant: 'sage',
                        });
                      }}
                      className={cn(
                        'rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                        selected
                          ? 'border-[#762BEE] bg-[var(--violet-soft)]/60 ring-1 ring-[#762BEE]/40'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/50'
                      )}
                    >
                      <p className="text-xs sm:text-sm font-bold text-[var(--text-strong)]">{opt.label}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{opt.hint}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['floral', 'astronomy'] as ProgressiveRoomTheme[]).map((themeId) => {
                  const def = PROGRESSIVE_ROOM_THEMES[themeId];
                  const active = profile.roomTheme === themeId;
                  return (
                    <button
                      key={themeId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        void updateProfile({ roomTheme: themeId });
                        showToast({
                          title: `My Room: ${def.name}`,
                          description: `Stage ${roomProgression.unlockedStage} (${roomProgression.stageMeta.title}) preserved`,
                          variant: 'sage',
                        });
                      }}
                      className={cn(
                        'group overflow-hidden rounded-2xl border text-left transition-all cursor-pointer',
                        active
                          ? 'border-[#762BEE] ring-2 ring-[#762BEE]/45 bg-[var(--violet-soft)]/45'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:border-[#762BEE]/35'
                      )}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#160D30]">
                        <img
                          src={def.stageImages[roomProgression.unlockedStage]}
                          alt={`${def.name} stage ${roomProgression.unlockedStage}`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {active && (
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#762BEE] px-2.5 py-0.5 text-[10px] font-bold text-[#FFF9FC] shadow">
                            <Check className="h-3 w-3" /> Active
                          </span>
                        )}
                      </div>
                      <div className="p-3 space-y-0.5">
                        <p className="text-xs sm:text-sm font-bold text-[var(--text-strong)]">{def.name}</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">{def.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Companion Visibility & Position Controls */}
            <div className="border-t border-[var(--border-warm)] pt-4 space-y-3">
              <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
                Companion display
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-strong)]">
                      Show anime companion
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Display character on Home, Focus &amp; Reminders
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={profile.companion.visible}
                    onChange={(e) =>
                      void updateCompanionSettings({ visible: e.target.checked })
                    }
                    className="h-4.5 w-4.5 accent-[#762BEE] cursor-pointer"
                  />
                </label>

                <div className="space-y-1.5 rounded-2xl border border-[var(--border-warm)] px-3.5 py-2.5">
                  <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                    Home banner position
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['right', 'left', 'floating'] as CompanionPosition[]).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => void updateCompanionSettings({ position: pos })}
                        className={cn(
                          'rounded-xl py-1 text-xs font-semibold capitalize transition-colors cursor-pointer',
                          profile.companion.position === pos
                            ? 'bg-[#762BEE] text-[#FFF9FC]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        )}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Palette, Midnight Night Mode & Tone */}
          <Card padding="md" className="space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-warm)] pb-3.5">
              <Palette className="h-4.5 w-4.5 text-[#FF686B]" />
              <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
                Appearance &amp; atmosphere
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {THEMES.map((theme) => {
                const active = profile.theme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      setTheme(theme.id);
                      showToast({ title: `Theme: ${theme.name}`, variant: 'sage' });
                    }}
                    aria-pressed={active}
                    className={cn(
                      'rounded-2xl border p-3.5 text-left transition-all cursor-pointer space-y-2',
                      active
                        ? 'border-[#762BEE] bg-[var(--violet-soft)]/55 ring-1 ring-[#762BEE]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {theme.swatches.map((hex) => (
                          <span
                            key={hex}
                            style={{ backgroundColor: hex }}
                            className="h-4 w-4 rounded-full border border-[var(--border-warm)]"
                          />
                        ))}
                      </div>
                      {active && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#762BEE] text-[#FFF9FC]">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[var(--text-strong)]">{theme.name}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {theme.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] p-3.5 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Moon className="h-4 w-4 text-[#762BEE]" />
                  <div>
                    <p className="text-sm font-medium text-[var(--text-strong)]">Midnight dark mode</p>
                    <p className="text-xs text-[var(--text-secondary)]">Deep indigo night surface</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={profile.darkMode}
                  onChange={(e) => void updateProfile({ darkMode: e.target.checked })}
                  className="h-4.5 w-4.5 accent-[#762BEE] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] p-3.5 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-[#FF686B]" />
                  <div>
                    <p className="text-sm font-medium text-[var(--text-strong)]">
                      Character animations
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Breathing, blinking &amp; celebrations
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={profile.animationsEnabled}
                  onChange={(e) => void updateProfile({ animationsEnabled: e.target.checked })}
                  className="h-4.5 w-4.5 accent-[#762BEE] cursor-pointer"
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
                Companion tone
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PERSONALITY_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => void updateProfile({ reminderPersonality: p.id })}
                    aria-pressed={profile.reminderPersonality === p.id}
                    className={cn(
                      'rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer',
                      profile.reminderPersonality === p.id
                        ? 'border-[#762BEE] bg-[var(--violet-soft)]/65'
                        : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/40'
                    )}
                  >
                    <p className="text-xs sm:text-sm font-bold text-[var(--text-strong)]">
                      {p.label}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">{p.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Home visibility</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    { key: 'showCompanion', label: `Show ${profile.companionName}` },
                    { key: 'showProgress', label: 'Daily progress bar' },
                  ] as { key: keyof DashboardVisibility; label: string }[]
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] px-3.5 py-2.5 text-xs sm:text-sm cursor-pointer"
                  >
                    <span className="text-[var(--text-strong)]">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={profile.dashboardVisibility[item.key]}
                      onChange={() => toggleDashboardItem(item.key)}
                      className="h-4 w-4 accent-[#762BEE] cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          </Card>

          {/* Install Bloom App Card */}
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--violet-soft)] text-[#762BEE]">
                  <Download className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-editorial text-lg sm:text-xl font-bold text-[var(--text-strong)]">
                    Install Bloom App
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {pwa.isStandalone
                      ? 'Running as a standalone installed app on this device.'
                      : 'Install Bloom to your home screen or desktop for full-screen focus and offline launch.'}
                  </p>
                </div>
              </div>

              {pwa.isStandalone ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--violet-soft)] px-3 py-1 text-xs font-bold text-[#762BEE]">
                  <Check className="h-3.5 w-3.5" />
                  Installed
                </span>
              ) : pwa.canInstall ? (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    const outcome = await promptInstallApp();
                    if (outcome === 'accepted') {
                      showToast({
                        title: 'Installing Bloom',
                        description: 'Look for Bloom on your home screen or app launcher.',
                        variant: 'sage',
                      });
                    }
                  }}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  Install App
                </Button>
              ) : null}
            </div>

            {!pwa.isStandalone && !pwa.canInstall && (
              <div className="rounded-2xl bg-[var(--bg-subtle)]/55 px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                In Chrome or Edge, tap the install icon in the address bar or browser menu (<strong className="text-[var(--text-strong)]">Install Bloom</strong>). On iPhone/iPad Safari, tap <strong className="text-[var(--text-strong)]">Share → Add to Home Screen</strong>.
              </div>
            )}

            {pwa.needRefresh && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#762BEE]/25 bg-[var(--violet-soft)]/70 px-4 py-2.5 text-xs">
                <span className="font-semibold text-[var(--violet-deep)]">
                  An app update is downloaded and ready.
                </span>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => void applyAppUpdate()}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Refresh to update
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 2: Settings > Personalization > Wallpapers */}
      {activeTab === 'wallpapers' && <WallpaperSettingsSection />}

      {/* Tab 3: Reminders */}
      {activeTab === 'reminders' && <ReminderSettingsSection />}

      {/* Tab 4: Privacy Lock & Account */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <SecuritySettingsSection />

          <Card padding="md" className="space-y-4">
            <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
              Account &amp; workspace
            </h2>

            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              {supabaseConfigured
                ? 'Your habits, schedule, journal diary, focus sessions, and scene preferences sync privately to your account.'
                : 'Preview workspace running locally with sample data. Connect your account credentials to enable cloud sync.'}
            </p>

            {!supabaseConfigured && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={resetDemoWorkspace}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Restore sample workspace
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void clearWorkspaceToEmpty();
                  }}
                >
                  Preview empty state
                </Button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-warm)]">
              <Button
                variant="secondary"
                onClick={handleLogout}
                leftIcon={<LogOut className="h-4 w-4" />}
              >
                {isDemoMode ? 'Exit preview' : 'Log out'}
              </Button>

              <Button
                variant="rose"
                onClick={() => setDeleteDialogOpen(true)}
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                Delete workspace data
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 5: Connected Features & Companion Capabilities */}
      {activeTab === 'integrations' && (
        <Card padding="md" className="space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[var(--border-warm)] pb-3.5">
            <Smartphone className="h-4.5 w-4.5 text-[#762BEE]" />
            <div>
              <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
                Connected experiences
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Optional companion tools and upcoming personal features.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              {
                name: 'Smart Planning & Goal Helper',
                status: 'Coming soon',
                detail:
                  'Upcoming assistant tools to turn large goals into gentle daily schedules and manageable steps.',
              },
              {
                name: 'Music Playlists & Listening History',
                status: 'Study soundscapes active · External sync optional',
                detail:
                  'Built-in study music works automatically; personal streaming playlists will be optional later.',
              },
              {
                name: 'Mobile Focus Controls & Alarms',
                status: nativeCaps.isCapacitorNative ? 'Active on Android app' : 'Available on Android app',
                detail:
                  'Screen-time reminders, distraction controls, and lock-screen alarms require Android mobile permissions.',
              },
              {
                name: 'Device Biometric Unlock',
                status: nativeCaps.biometricWebAuthnAvailable
                  ? 'Supported on this device'
                  : 'Unavailable in current browser',
                detail:
                  'Set an App PIN under Privacy & Account first to turn on Face ID, Touch ID, or fingerprint unlock.',
              },
            ].map((item) => (
              <div
                key={item.name}
                className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/45 p-3.5 space-y-1"
              >
                <p className="text-sm font-bold text-[var(--text-strong)]">{item.name}</p>
                <p className="text-[11px] font-semibold text-[#762BEE]">{item.status}</p>
                <p className="text-[var(--text-secondary)] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Delete all saved workspace data?"
        description={
          isDemoMode
            ? 'This clears your preview data and returns to the home screen.'
            : 'This permanently erases your habits, completions, journal pages, schedule items, and focus history, then signs you out.'
        }
        confirmLabel="Delete data"
        onConfirm={async () => {
          const ok = await clearWorkspaceToEmpty();
          if (ok) {
            await exitSession();
            navigate('/');
          }
        }}
      />
    </div>
  );
}
