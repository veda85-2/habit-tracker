import { useState, type FormEvent } from 'react';
import {
  Check,
  Database,
  LayoutGrid,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MisoCompanion } from '../components/companion/MisoCompanion';
import { ReminderSettingsSection } from '../components/reminders/ReminderSettingsSection';
import { SecuritySettingsSection } from '../components/security/SecuritySettingsSection';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { InputField, TextAreaField } from '../components/ui/Input';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import type { DashboardVisibility, ReminderPersonality, ThemeId } from '../types';
import { cn } from '../utils/cn';

const THEMES: {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'linen',
    name: 'Editorial Linen',
    description: 'Warm ivory paper with sage & dusty pink.',
    swatches: ['#F8F5EF', '#A8B5A2', '#DDB7B1'],
  },
  {
    id: 'sage',
    name: 'Sage Meadow',
    description: 'Soft botanical mist with forest contrast.',
    swatches: ['#F3F6F1', '#99AA92', '#D4CEE0'],
  },
  {
    id: 'rose',
    name: 'Warm Rose Paper',
    description: 'Blush parchment with mocha ink & sand.',
    swatches: ['#F9F3F0', '#DDB7B1', '#E8DED1'],
  },
];

const PERSONALITY_OPTIONS: { id: ReminderPersonality; label: string; desc: string }[] = [
  { id: 'gentle', label: 'Gentle', desc: 'Soft, unhurried phrasing' },
  { id: 'encouraging', label: 'Encouraging', desc: 'Warm cheerful support' },
  { id: 'focused', label: 'Focused', desc: 'Minimal and direct' },
];

export function ProfileSettingsPage() {
  const navigate = useNavigate();
  const {
    profile,
    updateProfile,
    setTheme,
    showToast,
    resetDemoWorkspace,
    clearWorkspaceToEmpty,
    triggerCompanionBurst,
  } = useApp();
  const { isDemoMode, supabaseConfigured, exitSession } = useAuth();

  const [preferredName, setPreferredName] = useState(profile.preferredName);
  const [companionName, setCompanionName] = useState(profile.companionName);
  const [bio, setBio] = useState(profile.bio);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!preferredName.trim()) {
      showToast({ title: 'Please enter a preferred name.', variant: 'rose' });
      return;
    }
    updateProfile({
      preferredName: preferredName.trim(),
      companionName: companionName.trim() || 'Miso',
      bio: bio.trim(),
    });
    showToast({
      title: 'Profile & companion saved',
      variant: 'sage',
    });
  };

  const toggleDashboardItem = (key: keyof DashboardVisibility) => {
    updateProfile({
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
    <div className="mx-auto max-w-3xl space-y-6 min-w-0">
      <div className="space-y-1">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
          Profile &amp; preferences
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Personalize {profile.companionName}, paper palette, reminders, and privacy locks.
        </p>
      </div>

      {/* Profile & Companion Naming */}
      <Card padding="md" className="space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <User className="h-4.5 w-4.5 text-[var(--sage-deep)]" />
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
              Profile &amp; companion
            </h2>
          </div>
          <MisoCompanion
            state="idle"
            name={companionName || 'Miso'}
            animationsEnabled={profile.animationsEnabled}
            size="sm"
            onClick={() => triggerCompanionBurst('playful')}
          />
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
              placeholder="Miso"
            />
          </div>

          <InputField
            label="Account email"
            value={profile.email}
            disabled
            hint={isDemoMode ? 'Demo Mode placeholder · Real sync awaits Phase 2.' : undefined}
          />

          <TextAreaField
            label="Personal intention note"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={2}
          />

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm">
              Save details
            </Button>
          </div>
        </form>
      </Card>

      {/* Personalization: Theme, Dark Mode, Animations, Personality, Dashboard Visibility */}
      <Card padding="md" className="space-y-5">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-warm)] pb-3.5">
          <Palette className="h-4.5 w-4.5 text-[var(--rose-deep)]" />
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
            Personalization
          </h2>
        </div>

        {/* Color Themes */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Colour palette
          </span>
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
                      ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)]/55 ring-1 ring-[var(--sage-deep)]'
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
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-strong)]">{theme.name}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {theme.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dark Mode & Animations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] p-3.5 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Moon className="h-4 w-4 text-[var(--lavender-deep)]" />
              <div>
                <p className="text-sm font-medium text-[var(--text-strong)]">Dark mode</p>
                <p className="text-xs text-[var(--text-secondary)]">Warm evening mocha surface</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={profile.darkMode}
              onChange={(e) => updateProfile({ darkMode: e.target.checked })}
              className="h-4.5 w-4.5 accent-[var(--sage-deep)] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] p-3.5 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[var(--sage-deep)]" />
              <div>
                <p className="text-sm font-medium text-[var(--text-strong)]">
                  Companion animations
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {profile.companionName} breathing &amp; hops
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={profile.animationsEnabled}
              onChange={(e) => updateProfile({ animationsEnabled: e.target.checked })}
              className="h-4.5 w-4.5 accent-[var(--sage-deep)] cursor-pointer"
            />
          </label>
        </div>

        {/* Reminder Personality */}
        <div className="space-y-2">
          <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Companion tone
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PERSONALITY_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => updateProfile({ reminderPersonality: p.id })}
                aria-pressed={profile.reminderPersonality === p.id}
                className={cn(
                  'rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer',
                  profile.reminderPersonality === p.id
                    ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)]/65'
                    : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/40'
                )}
              >
                <p className="text-xs sm:text-sm font-semibold text-[var(--text-strong)]">
                  {p.label}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Dashboard Visibility */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Dashboard visibility</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                { key: 'showGreeting', label: 'Personalized greeting' },
                { key: 'showCompanion', label: `Animated ${profile.companionName}` },
                { key: 'showWeeklyStrip', label: 'Weekly date selector' },
                { key: 'showProgress', label: 'Daily completion progress' },
              ] as { key: keyof DashboardVisibility; label: string }[]
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-warm)] px-3.5 py-2.5 text-xs sm:text-sm cursor-pointer"
              >
                <span className="text-[var(--text-strong)]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={profile.dashboardVisibility[item.key]}
                  onChange={() => toggleDashboardItem(item.key)}
                  className="h-4 w-4 accent-[var(--sage-deep)] cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>
      </Card>

      {/* Reminder System Section */}
      <ReminderSettingsSection />

      {/* Privacy & Lock Security Section */}
      <SecuritySettingsSection />

      {/* Demo Workspace Controls & Session Actions */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-warm)] pb-3.5">
          <Database className="h-4.5 w-4.5 text-[var(--lavender-deep)]" />
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
            Workspace &amp; account
          </h2>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
          {supabaseConfigured ? (
            <>
              Connected to <strong>Supabase Auth &amp; PostgreSQL</strong> with Row Level Security.
              Your habits, completions, journal entries, focus sessions, and preferences persist
              across refreshes.
            </>
          ) : (
            <>
              Bloom runs in <strong>Phase 1 Demo Workspace</strong> using temporary in-memory
              sample data. No private data or plaintext credentials are stored remotely.
            </>
          )}
        </p>

        {!supabaseConfigured && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={resetDemoWorkspace}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Restore sample demo data
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void clearWorkspaceToEmpty();
              }}
            >
              Preview empty states
            </Button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-warm)]">
          <Button
            variant="secondary"
            onClick={handleLogout}
            leftIcon={<LogOut className="h-4 w-4" />}
          >
            {isDemoMode ? 'Exit Demo Mode' : 'Log out'}
          </Button>

          <Button
            variant="rose"
            onClick={() => setDeleteDialogOpen(true)}
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            {supabaseConfigured ? 'Delete workspace data' : 'Delete account'}
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title={supabaseConfigured ? 'Delete all saved workspace data?' : 'Delete account?'}
        description={
          isDemoMode
            ? 'In Demo Mode, confirming clears your temporary in-memory session and returns home.'
            : 'This permanently deletes your habits, completions, journal entries, focus sessions, and preferences from Supabase and signs you out. Removing the auth.users login record itself requires a backend Edge Function.'
        }
        confirmLabel={isDemoMode ? 'Clear demo & exit' : 'Delete data & sign out'}
        onConfirm={async () => {
          await clearWorkspaceToEmpty();
          await exitSession();
          navigate('/');
        }}
      />
    </div>
  );
}
