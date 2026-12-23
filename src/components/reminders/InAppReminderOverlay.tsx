import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Check, Clock, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { MisoCompanion } from '../companion/MisoCompanion';
import { Button } from '../ui/Button';

export function InAppReminderOverlay() {
  const {
    profile,
    activeReminderAlert,
    snoozeActiveAlert,
    dismissActiveAlert,
    completeFromReminder,
  } = useApp();

  if (!activeReminderAlert) return null;

  const isStrict = activeReminderAlert.mode === 'strict';

  return (
    <AnimatePresence>
      {isStrict ? (
        <div
          key={activeReminderAlert.id}
          role="dialog"
          aria-modal="true"
          aria-labelledby="strict-reminder-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#221D1A]/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-editorial)] space-y-5 text-center"
          >
            <div className="flex justify-center">
              <MisoCompanion
                state="encouraging"
                name={profile.companionName}
                animationsEnabled={profile.animationsEnabled}
                size="sm"
              />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rose-soft)] px-3 py-1 text-xs font-medium text-[var(--rose-deep)]">
                <BellRing className="h-3.5 w-3.5" />
                <span>Attentive reminder · {activeReminderAlert.scheduledTime}</span>
              </span>
              <h2
                id="strict-reminder-title"
                className="font-editorial text-2xl font-semibold text-[var(--text-strong)]"
              >
                {activeReminderAlert.habitTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {profile.companionName} is checking in. Mark complete, snooze, or dismiss when ready.
              </p>
            </div>

            <div className="space-y-2.5">
              <Button
                variant="primary"
                className="w-full"
                onClick={completeFromReminder}
                leftIcon={<Check className="h-4 w-4" />}
              >
                Mark complete
              </Button>

              <div className="grid grid-cols-3 gap-2">
                {([5, 10, 15] as const).map((mins) => (
                  <Button
                    key={mins}
                    variant="secondary"
                    size="sm"
                    onClick={() => snoozeActiveAlert(mins)}
                    leftIcon={<Clock className="h-3 w-3" />}
                  >
                    {mins}m
                  </Button>
                ))}
              </div>

              <Button variant="ghost" size="sm" className="w-full" onClick={dismissActiveAlert}>
                Dismiss
              </Button>
            </div>
          </motion.div>
        </div>
      ) : (
        <motion.div
          key={activeReminderAlert.id}
          role="status"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-editorial)] space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--rose-soft)] text-[var(--rose-deep)]">
                <BellRing className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {profile.companionName} · {activeReminderAlert.scheduledTime}
                </p>
                <p className="text-sm font-semibold text-[var(--text-strong)] truncate">
                  {activeReminderAlert.habitTitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissActiveAlert}
              aria-label="Dismiss reminder"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-strong)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="primary"
              size="sm"
              onClick={completeFromReminder}
              leftIcon={<Check className="h-3.5 w-3.5" />}
            >
              Complete
            </Button>
            {([5, 10, 15] as const).map((mins) => (
              <Button
                key={mins}
                variant="secondary"
                size="sm"
                onClick={() => snoozeActiveAlert(mins)}
              >
                +{mins}m
              </Button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
