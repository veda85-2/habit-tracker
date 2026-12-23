import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, CalendarClock, Check, Clock, Play, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../contexts/AppContext';
import { AnimeCompanion } from '../companion/AnimeCompanion';
import { formatClockLabel } from '../habits/HabitRow';
import { Button } from '../ui/Button';

/**
 * Character-based interactive reminder interface.
 * Remains visible while Bloom is open until acknowledged by the user.
 */
export function InAppReminderOverlay() {
  const navigate = useNavigate();
  const {
    profile,
    companionProgression,
    activeReminderAlert,
    snoozeActiveAlert,
    rescheduleActiveAlert,
    dismissActiveAlert,
    completeFromReminder,
  } = useApp();

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [nextTime, setNextTime] = useState('17:00');

  if (!activeReminderAlert) return null;

  const isStrict = activeReminderAlert.mode === 'strict';
  const timeText = formatClockLabel(activeReminderAlert.scheduledTime);

  const handleStartNow = () => {
    const title = activeReminderAlert.habitTitle;
    const habitId = activeReminderAlert.habitId;
    dismissActiveAlert();
    navigate(
      `/focus?habitId=${encodeURIComponent(habitId)}&title=${encodeURIComponent(title)}`
    );
  };

  return (
    <AnimatePresence>
      <div
        key={activeReminderAlert.id}
        role={isStrict ? 'dialog' : 'status'}
        aria-modal={isStrict ? 'true' : undefined}
        aria-labelledby="character-reminder-title"
        className={
          isStrict
            ? 'fixed inset-0 z-50 flex items-center justify-center p-4'
            : 'fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-[400px] z-50'
        }
      >
        {isStrict && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#160D30]/65 backdrop-blur-sm"
          />
        )}

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.96 }}
          className="relative z-10 w-full max-w-md rounded-3xl border border-[#762BEE]/25 bg-[var(--bg-card)] p-5 sm:p-6 shadow-[var(--shadow-editorial)] space-y-4"
        >
          {/* Header with Dismiss Icon & Companion Pointing at Watch */}
          <div className="flex items-start gap-3">
            {profile.companion.visible && (
              <div className="shrink-0">
                <AnimeCompanion
                  state="pointing-watch"
                  name={profile.companionName}
                  outfitId={companionProgression.currentOutfitId}
                  animationsEnabled={profile.animationsEnabled}
                  size="md"
                />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--coral-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--coral-deep)]">
                  <BellRing className="h-3 w-3" />
                  <span>{timeText}</span>
                </span>
                <button
                  type="button"
                  onClick={dismissActiveAlert}
                  aria-label="Dismiss reminder"
                  className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2
                id="character-reminder-title"
                className="font-editorial text-lg sm:text-xl font-bold leading-snug text-[var(--text-strong)]"
              >
                {profile.preferredName}, it&apos;s {timeText}.
              </h2>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                Time to <span className="font-bold text-[#762BEE]">{activeReminderAlert.habitTitle}</span>.
              </p>
            </div>
          </div>

          {/* Primary Actions: Start now, Snooze 10 minutes, Reschedule, Dismiss */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="coral"
                size="sm"
                className="w-full"
                onClick={handleStartNow}
                leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
              >
                Start now
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={() => snoozeActiveAlert(10)}
                leftIcon={<Clock className="h-3.5 w-3.5" />}
              >
                Snooze 10m
              </Button>
            </div>

            {rescheduleOpen ? (
              <div className="flex items-center gap-2 rounded-2xl bg-[var(--bg-subtle)] p-2">
                <input
                  type="time"
                  value={nextTime}
                  onChange={(e) => setNextTime(e.target.value)}
                  aria-label="New reminder time"
                  className="flex-1 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-strong)]"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    void rescheduleActiveAlert(nextTime);
                    setRescheduleOpen(false);
                  }}
                >
                  Save
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRescheduleOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setNextTime(activeReminderAlert.scheduledTime);
                      setRescheduleOpen(true);
                    }}
                    leftIcon={<CalendarClock className="h-3.5 w-3.5" />}
                  >
                    Reschedule
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={completeFromReminder}
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                  >
                    Done
                  </Button>
                </div>

                <Button variant="ghost" size="sm" onClick={dismissActiveAlert}>
                  Dismiss
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
