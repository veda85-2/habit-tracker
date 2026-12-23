import { useEffect, useState } from 'react';
import { Bell, Info, Moon, Volume2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  getNotificationPermission,
  getWebPushReadiness,
  requestNotificationPermission,
  subscribeToWebPush,
  type NotificationPermissionState,
  type WebPushReadiness,
} from '../../services/pushService';
import { ALARM_SOUND_OPTIONS, playAlarmSound } from '../../services/soundService';
import type { AlarmSoundId, ReminderMode, Weekday } from '../../types';
import { cn } from '../../utils/cn';
import { WEEKDAY_SHORT_LABELS } from '../../utils/date';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function ReminderSettingsSection() {
  const {
    profile,
    habits,
    updateProfile,
    updateHabitReminder,
    triggerSampleReminder,
    showToast,
  } = useApp();

  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [pushReadiness, setPushReadiness] = useState<WebPushReadiness | null>(null);

  useEffect(() => {
    void getWebPushReadiness().then(setPushReadiness);
  }, []);

  const { notifications } = profile;
  const activeHabits = habits.filter((h) => !h.archived);

  const updateNotifications = (patch: Partial<typeof notifications>) => {
    updateProfile({
      notifications: {
        ...notifications,
        ...patch,
      },
    });
  };

  const handleRequestPermission = async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
    showToast({
      title:
        next === 'granted'
          ? 'Browser notifications allowed'
          : next === 'denied'
            ? 'Notifications blocked in browser'
            : 'Notification permission unchanged',
      variant: next === 'granted' ? 'sage' : 'neutral',
    });
  };

  const handleConnectWebPush = async () => {
    const res = await subscribeToWebPush();
    showToast({
      title: res.ok ? 'Web Push enabled' : 'Phase 2 backend required',
      description: res.message,
      variant: res.ok ? 'sage' : 'neutral',
    });
  };

  const toggleHabitDay = (habitId: string, day: Weekday) => {
    const habit = activeHabits.find((h) => h.id === habitId);
    if (!habit) return;
    const current = habit.reminder ?? {
      enabled: true,
      time: '08:30',
      weekdays: habit.weekdays,
    };
    const nextDays = current.weekdays.includes(day)
      ? current.weekdays.filter((d) => d !== day)
      : [...current.weekdays, day];
    updateHabitReminder(habitId, {
      ...current,
      weekdays: nextDays.length > 0 ? nextDays : [day],
    });
  };

  return (
    <Card padding="md" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-warm)] pb-3.5">
        <div className="flex items-center gap-2.5">
          <Bell className="h-4.5 w-4.5 text-[var(--ochre-deep)]" />
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
            Reminders &amp; gentle alarms
          </h2>
        </div>
        <Button variant="secondary" size="sm" onClick={() => triggerSampleReminder()}>
          Test reminder alert
        </Button>
      </div>

      {/* Honest In-App vs Background Reminder Scope */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
        <Info className="h-4 w-4 shrink-0 text-[var(--sage-deep)] mt-0.5" />
        <span>
          <strong>In-app reminders work while Bloom is open</strong> (including sounds and 5/10/15
          minute snoozes). Browsers cannot guarantee reliable alarms when an app is completely closed
          without a server-driven Web Push backend (prepared below for Phase 2).
        </span>
      </div>

      {/* Master Enable + Mode */}
      <div className="space-y-3">
        <label className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-warm)] p-3.5 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[var(--text-strong)]">
              Enable in-app habit reminders
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Alerts fire at scheduled habit times while Bloom is open.
            </p>
          </div>
          <input
            type="checkbox"
            checked={notifications.remindersEnabled}
            onChange={(e) => updateNotifications({ remindersEnabled: e.target.checked })}
            className="h-4.5 w-4.5 accent-[var(--sage-deep)] cursor-pointer"
          />
        </label>

        {/* Gentle vs Strict Mode */}
        <div className="space-y-2">
          <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Reminder mode
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                {
                  id: 'gentle',
                  title: 'Gentle mode',
                  desc: 'Calm corner banner with quick complete or snooze.',
                },
                {
                  id: 'strict',
                  title: 'Strict mode',
                  desc: 'Focused modal dialog requiring action before closing.',
                },
              ] as { id: ReminderMode; title: string; desc: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateNotifications({ mode: opt.id })}
                aria-pressed={notifications.mode === opt.id}
                className={cn(
                  'rounded-2xl border p-3.5 text-left transition-colors cursor-pointer',
                  notifications.mode === opt.id
                    ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)]/70'
                    : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/40'
                )}
              >
                <p className="text-sm font-semibold text-[var(--text-strong)]">{opt.title}</p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Alarm Sound Selection */}
      <div className="space-y-2">
        <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          In-app alarm sound
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ALARM_SOUND_OPTIONS.map((sound) => {
            const active = notifications.sound === sound.id;
            return (
              <div
                key={sound.id}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 transition-colors',
                  active
                    ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)]/60'
                    : 'border-[var(--border-warm)] bg-[var(--bg-card)]'
                )}
              >
                <button
                  type="button"
                  onClick={() => updateNotifications({ sound: sound.id as AlarmSoundId })}
                  className="flex-1 text-left cursor-pointer min-w-0"
                >
                  <p className="text-xs sm:text-sm font-medium text-[var(--text-strong)]">
                    {sound.label}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {sound.description}
                  </p>
                </button>
                {sound.id !== 'silent' && (
                  <button
                    type="button"
                    onClick={() => playAlarmSound(sound.id)}
                    aria-label={`Preview ${sound.label}`}
                    className="rounded-xl p-1.5 text-[var(--sage-deep)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quiet Hours */}
      <div className="rounded-2xl border border-[var(--border-warm)] p-3.5 space-y-3">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div className="flex items-center gap-2">
            <Moon className="h-4 w-4 text-[var(--lavender-deep)]" />
            <div>
              <p className="text-sm font-medium text-[var(--text-strong)]">Quiet hours</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Silence chimes and popups during rest hours.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={notifications.quietHours.enabled}
            onChange={(e) =>
              updateNotifications({
                quietHours: { ...notifications.quietHours, enabled: e.target.checked },
              })
            }
            className="h-4.5 w-4.5 accent-[var(--sage-deep)] cursor-pointer"
          />
        </label>

        {notifications.quietHours.enabled && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-secondary)]">Start</span>
              <input
                type="time"
                value={notifications.quietHours.start}
                onChange={(e) =>
                  updateNotifications({
                    quietHours: { ...notifications.quietHours, start: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-sm text-[var(--text-strong)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-secondary)]">End</span>
              <input
                type="time"
                value={notifications.quietHours.end}
                onChange={(e) =>
                  updateNotifications({
                    quietHours: { ...notifications.quietHours, end: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-sm text-[var(--text-strong)]"
              />
            </label>
          </div>
        )}
      </div>

      {/* Individual Habit Reminders */}
      <div className="space-y-2.5">
        <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          Per-habit schedules
        </span>
        {activeHabits.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            Create habits to customize individual reminder schedules.
          </p>
        ) : (
          <div className="space-y-2">
            {activeHabits.map((habit) => {
              const rem = habit.reminder ?? {
                enabled: false,
                time: '08:30',
                weekdays: habit.weekdays,
              };
              return (
                <div
                  key={habit.id}
                  className="rounded-2xl border border-[var(--border-warm)] px-3.5 py-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={rem.enabled}
                        onChange={(e) =>
                          updateHabitReminder(habit.id, {
                            ...rem,
                            enabled: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-[var(--sage-deep)] cursor-pointer"
                      />
                      <span className="text-sm font-medium text-[var(--text-strong)] truncate">
                        {habit.title}
                      </span>
                    </label>

                    {rem.enabled && (
                      <input
                        type="time"
                        value={rem.time}
                        aria-label={`Reminder time for ${habit.title}`}
                        onChange={(e) =>
                          updateHabitReminder(habit.id, {
                            ...rem,
                            time: e.target.value,
                          })
                        }
                        className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-2.5 py-1 text-xs text-[var(--text-strong)]"
                      />
                    )}
                  </div>

                  {rem.enabled && (
                    <div className="flex flex-wrap gap-1">
                      {WEEKDAY_SHORT_LABELS.map((day) => {
                        const active = rem.weekdays.includes(day.value);
                        return (
                          <button
                            key={day.value}
                            type="button"
                            onClick={() => toggleHabitDay(habit.id, day.value)}
                            className={cn(
                              'rounded-lg border px-2 py-0.5 text-[10px] font-medium cursor-pointer',
                              active
                                ? 'border-[var(--rose-deep)] bg-[var(--rose-soft)] text-[var(--rose-deep)]'
                                : 'border-[var(--border-warm)] text-[var(--text-muted)]'
                            )}
                          >
                            {day.short}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Browser Permission & Web Push Preparation */}
      <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[var(--text-strong)]">
              Browser notification permission:{' '}
              <span className="uppercase">{permission}</span>
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Web Push API:{' '}
              {pushReadiness?.supported ? 'Browser capable · Awaiting Phase 2 VAPID server' : 'Not supported in this browser'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {permission !== 'granted' && permission !== 'unsupported' && (
              <Button variant="secondary" size="sm" onClick={handleRequestPermission}>
                Allow notifications
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleConnectWebPush}>
              Web Push setup (Phase 2)
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
