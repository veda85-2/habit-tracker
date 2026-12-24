import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bell, Clock } from 'lucide-react';
import {
  HABIT_CATEGORIES,
  TIME_OF_DAY_OPTIONS,
  type Habit,
  type HabitCategory,
  type HabitColor,
  type HabitDraft,
  type HabitFrequency,
  type HabitIconName,
  type TimeOfDay,
  type Weekday,
} from '../../types';
import { cn } from '../../utils/cn';
import {
  CATEGORY_DEFAULT_COLOR,
  HABIT_COLOR_TOKENS,
  HABIT_ICON_LIST,
  getHabitIconComponent,
} from '../../utils/colors';
import { useApp } from '../../contexts/AppContext';
import { createHabitClientKey } from '../../services/habitService';
import { WEEKDAY_SHORT_LABELS } from '../../utils/date';
import { findDuplicateActiveHabit, formatClockLabel } from '../../utils/scheduling';
import { validateHabitForm } from '../../utils/validation';
import { Button } from '../ui/Button';
import { InputField, TextAreaField } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (draft: HabitDraft) => Promise<void> | void;
  initialHabit?: Habit | null;
  existingHabits?: Habit[];
}

const COLOR_OPTIONS: HabitColor[] = ['violet', 'coral', 'lavender', 'indigo', 'mint'];

export function HabitFormModal({
  open,
  onClose,
  onSave,
  initialHabit,
  existingHabits = [],
}: HabitFormModalProps) {
  const { todayKey } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Personal Development');
  const [icon, setIcon] = useState<HabitIconName>('Sparkles');
  const [color, setColor] = useState<HabitColor>('violet');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [weekdays, setWeekdays] = useState<Weekday[]>([1, 2, 3, 4, 5]);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Morning');
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [startDate, setStartDate] = useState(todayKey);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('16:00');
  const [reminderWeekdays, setReminderWeekdays] = useState<Weekday[]>([0, 1, 2, 3, 4, 5, 6]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const submitLockRef = useRef(false);
  const sessionClientKeyRef = useRef<string>(createHabitClientKey());

  useEffect(() => {
    if (!open) {
      submitLockRef.current = false;
      return;
    }
    sessionClientKeyRef.current = createHabitClientKey();
    if (initialHabit) {
      setTitle(initialHabit.title);
      setDescription(initialHabit.description ?? '');
      setCategory(initialHabit.category);
      setIcon(initialHabit.icon);
      setColor(initialHabit.color);
      setFrequency(initialHabit.frequency);
      setWeekdays(initialHabit.weekdays);
      setTimeOfDay(initialHabit.timeOfDay);
      setScheduledTime(initialHabit.scheduledTime ?? '');
      setStartDate(initialHabit.startDate);
      setReminderEnabled(Boolean(initialHabit.reminder?.enabled));
      setReminderTime(initialHabit.reminder?.time ?? initialHabit.scheduledTime ?? '08:30');
      setReminderWeekdays(
        initialHabit.reminder?.weekdays ??
          (initialHabit.frequency === 'daily'
            ? [0, 1, 2, 3, 4, 5, 6]
            : initialHabit.weekdays)
      );
    } else {
      setTitle('');
      setDescription('');
      setCategory('Personal Development');
      setIcon('Sparkles');
      setColor('violet');
      setFrequency('daily');
      setWeekdays([1, 2, 3, 4, 5]);
      setTimeOfDay('Morning');
      setScheduledTime('');
      setStartDate(todayKey);
      setReminderEnabled(false);
      setReminderTime('08:30');
      setReminderWeekdays([0, 1, 2, 3, 4, 5, 6]);
    }
    setErrors({});
    setSaving(false);
    submitLockRef.current = false;
  }, [open, initialHabit, todayKey]);

  const toggleWeekday = (day: Weekday) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleReminderWeekday = (day: Weekday) => {
    setReminderWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleCategoryChange = (nextCategory: HabitCategory) => {
    setCategory(nextCategory);
    if (!initialHabit) {
      setColor(CATEGORY_DEFAULT_COLOR[nextCategory]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;

    const validation = validateHabitForm({
      title,
      frequency,
      weekdays,
      startDate,
    });
    const duplicate = findDuplicateActiveHabit(existingHabits, title, initialHabit?.id);
    if (duplicate) {
      setErrors({
        ...validation.errors,
        title: `You already have an active habit named "${duplicate.title}".`,
      });
      return;
    }
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const activeDays = frequency === 'daily' ? ([0, 1, 2, 3, 4, 5, 6] as Weekday[]) : weekdays;
    const effectiveReminderDays = reminderWeekdays.length > 0 ? reminderWeekdays : activeDays;

    submitLockRef.current = true;
    setSaving(true);
    try {
      await onSave({
        clientKey: initialHabit ? initialHabit.clientKey : sessionClientKeyRef.current,
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        icon,
        color,
        frequency,
        weekdays: activeDays,
        timeOfDay,
        scheduledTime: scheduledTime || undefined,
        startDate,
        reminder: {
          enabled: reminderEnabled,
          time: reminderTime,
          weekdays: effectiveReminderDays,
        },
      });
      onClose();
    } catch {
      // AppContext displays error toast cleanly; keep modal open for retry
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialHabit ? 'Edit habit' : 'New daily habit'}
      subtitle="Build a calm, steady routine shaped around your week."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <InputField
          label="Habit title"
          placeholder="e.g., Revise Network Analysis"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
          }}
          error={errors.title}
          maxLength={80}
        />

        <TextAreaField
          label="Note (optional)"
          placeholder="What makes this habit rewarding to begin?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="min-h-[68px]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="space-y-1.5 sm:col-span-1">
            <label
              htmlFor="habit-category"
              className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]"
            >
              Category
            </label>
            <select
              id="habit-category"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as HabitCategory)}
              className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2.5 text-sm text-[var(--text-strong)]"
            >
              {HABIT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <InputField
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            error={errors.startDate}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="habit-clock-time"
              className="inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-[var(--text-secondary)]"
            >
              <Clock className="h-3 w-3 text-[#762BEE]" />
              Scheduled time
            </label>
            <input
              id="habit-clock-time"
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2.5 text-sm text-[var(--text-strong)]"
            />
          </div>
        </div>

        {/* Time of day */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
            Part of day
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TIME_OF_DAY_OPTIONS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setTimeOfDay(slot)}
                aria-pressed={timeOfDay === slot}
                className={cn(
                  'rounded-2xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer',
                  timeOfDay === slot
                    ? 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                    : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                )}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        {/* Frequency */}
        <div className="space-y-2.5">
          <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
            Repeat cadence
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFrequency('daily')}
              aria-pressed={frequency === 'daily'}
              className={cn(
                'rounded-2xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer',
                frequency === 'daily'
                  ? 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                  : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              )}
            >
              Every day
            </button>
            <button
              type="button"
              onClick={() => setFrequency('weekdays')}
              aria-pressed={frequency === 'weekdays'}
              className={cn(
                'rounded-2xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer',
                frequency === 'weekdays'
                  ? 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                  : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              )}
            >
              Specific weekdays
            </button>
          </div>

          {frequency === 'weekdays' && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_SHORT_LABELS.map((day) => {
                  const active = weekdays.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => {
                        toggleWeekday(day.value);
                        if (errors.weekdays) setErrors((prev) => ({ ...prev, weekdays: '' }));
                      }}
                      aria-pressed={active}
                      aria-label={day.full}
                      className={cn(
                        'flex h-9 min-w-[38px] flex-1 items-center justify-center rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                        active
                          ? 'border-[#762BEE] bg-[#762BEE] text-[#FFF9FC]'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      )}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
              {errors.weekdays && (
                <p className="text-xs text-[#D93D43]">{errors.weekdays}</p>
              )}
            </div>
          )}
        </div>

        {/* Optional In-App Reminder */}
        <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/45 p-3.5 space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-strong)]">
              <Bell className="h-3.5 w-3.5 text-[#FF686B]" />
              Companion check-in reminder (while open)
            </span>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#762BEE] cursor-pointer"
            />
          </label>

          {reminderEnabled && (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="habit-reminder-time"
                  className="text-xs text-[var(--text-secondary)]"
                >
                  Reminder time
                </label>
                <input
                  id="habit-reminder-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-strong)]"
                />
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                Scheduled for <strong className="text-[var(--text-secondary)]">{scheduledTime ? `${formatClockLabel(scheduledTime)} (${timeOfDay})` : timeOfDay}</strong> · Check-in reminder at <strong className="text-[var(--text-secondary)]">{formatClockLabel(reminderTime)}</strong>.
              </p>

              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_SHORT_LABELS.map((day) => {
                  const active = reminderWeekdays.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => toggleReminderWeekday(day.value)}
                      aria-pressed={active}
                      className={cn(
                        'flex h-8 min-w-[34px] flex-1 items-center justify-center rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors',
                        active
                          ? 'border-[#FF686B] bg-[var(--coral-soft)] text-[var(--coral-deep)]'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-muted)]'
                      )}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Accent Color & Icon */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
              Accent color
            </span>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_OPTIONS.map((c) => {
                const token = HABIT_COLOR_TOKENS[c];
                const selected = color === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={token.label}
                    aria-pressed={selected}
                    style={{ backgroundColor: token.swatch }}
                    className={cn(
                      'h-8 w-8 rounded-full border-2 transition-transform cursor-pointer',
                      selected
                        ? 'scale-110 border-[#211441] ring-2 ring-[#762BEE]/40'
                        : 'border-white/80 hover:scale-105'
                    )}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
              Icon
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {HABIT_ICON_LIST.map((item) => {
                const IconComp = getHabitIconComponent(item.name);
                const selected = icon === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setIcon(item.name)}
                    title={item.label}
                    aria-label={item.label}
                    aria-pressed={selected}
                    className={cn(
                      'flex h-9 w-full items-center justify-center rounded-xl border transition-colors cursor-pointer',
                      selected
                        ? 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    )}
                  >
                    <IconComp className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-[var(--border-warm)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialHabit ? 'Save changes' : 'Create habit'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
