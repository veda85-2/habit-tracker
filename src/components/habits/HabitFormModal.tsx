import { useEffect, useState, type FormEvent } from 'react';
import { Bell } from 'lucide-react';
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
import { WEEKDAY_SHORT_LABELS, getTodayKey } from '../../utils/date';
import { validateHabitForm } from '../../utils/validation';
import { Button } from '../ui/Button';
import { InputField, TextAreaField } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (draft: HabitDraft) => void;
  initialHabit?: Habit | null;
}

const COLOR_OPTIONS: HabitColor[] = ['sage', 'rose', 'lavender', 'ochre', 'espresso'];

export function HabitFormModal({
  open,
  onClose,
  onSave,
  initialHabit,
}: HabitFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Personal Development');
  const [icon, setIcon] = useState<HabitIconName>('Sprout');
  const [color, setColor] = useState<HabitColor>('sage');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [weekdays, setWeekdays] = useState<Weekday[]>([1, 2, 3, 4, 5]);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Morning');
  const [startDate, setStartDate] = useState(getTodayKey());
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('08:30');
  const [reminderWeekdays, setReminderWeekdays] = useState<Weekday[]>([0, 1, 2, 3, 4, 5, 6]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (initialHabit) {
      setTitle(initialHabit.title);
      setDescription(initialHabit.description ?? '');
      setCategory(initialHabit.category);
      setIcon(initialHabit.icon);
      setColor(initialHabit.color);
      setFrequency(initialHabit.frequency);
      setWeekdays(initialHabit.weekdays);
      setTimeOfDay(initialHabit.timeOfDay);
      setStartDate(initialHabit.startDate);
      setReminderEnabled(Boolean(initialHabit.reminder?.enabled));
      setReminderTime(initialHabit.reminder?.time ?? '08:30');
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
      setIcon('Sprout');
      setColor('sage');
      setFrequency('daily');
      setWeekdays([1, 2, 3, 4, 5]);
      setTimeOfDay('Morning');
      setStartDate(getTodayKey());
      setReminderEnabled(false);
      setReminderTime('08:30');
      setReminderWeekdays([0, 1, 2, 3, 4, 5, 6]);
    }
    setErrors({});
  }, [open, initialHabit]);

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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateHabitForm({
      title,
      frequency,
      weekdays,
      startDate,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const activeDays = frequency === 'daily' ? ([0, 1, 2, 3, 4, 5, 6] as Weekday[]) : weekdays;

    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      icon,
      color,
      frequency,
      weekdays: activeDays,
      timeOfDay,
      startDate,
      reminder: reminderEnabled
        ? {
            enabled: true,
            time: reminderTime,
            weekdays: reminderWeekdays.length > 0 ? reminderWeekdays : activeDays,
          }
        : {
            enabled: false,
            time: reminderTime,
            weekdays: reminderWeekdays.length > 0 ? reminderWeekdays : activeDays,
          },
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialHabit ? 'Refine habit' : 'Plant a new habit'}
      subtitle="Shape a calm, realistic rhythm tailored to your week."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <InputField
          label="Habit title"
          placeholder="e.g., Morning journaling & herbal tea"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
          }}
          error={errors.title}
          maxLength={80}
        />

        <TextAreaField
          label="Gentle note (optional)"
          placeholder="Why does this step matter, or what makes it easy to begin?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="min-h-[68px]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="habit-category"
              className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Category
            </label>
            <select
              id="habit-category"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as HabitCategory)}
              className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)]"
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
        </div>

        {/* Time of day */}
        <div className="space-y-2">
          <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Preferred time of day
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TIME_OF_DAY_OPTIONS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setTimeOfDay(slot)}
                aria-pressed={timeOfDay === slot}
                className={cn(
                  'rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer',
                  timeOfDay === slot
                    ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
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
          <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Schedule cadence
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFrequency('daily')}
              aria-pressed={frequency === 'daily'}
              className={cn(
                'rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer',
                frequency === 'daily'
                  ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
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
                'rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer',
                frequency === 'weekdays'
                  ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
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
                        'flex h-9 min-w-[38px] flex-1 items-center justify-center rounded-xl border text-xs font-medium transition-all cursor-pointer',
                        active
                          ? 'border-[var(--sage-deep)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      )}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setWeekdays([1, 2, 3, 4, 5])}
                  className="text-[var(--sage-deep)] underline underline-offset-2 cursor-pointer"
                >
                  Weekdays (Mon–Fri)
                </button>
                <button
                  type="button"
                  onClick={() => setWeekdays([0, 6])}
                  className="text-[var(--sage-deep)] underline underline-offset-2 cursor-pointer"
                >
                  Weekends
                </button>
              </div>
              {errors.weekdays && (
                <p className="text-xs text-[#9E4F47]">{errors.weekdays}</p>
              )}
            </div>
          )}
        </div>

        {/* Optional In-App Reminder */}
        <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 p-3.5 space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-strong)]">
              <Bell className="h-3.5 w-3.5 text-[var(--rose-deep)]" />
              In-app reminder
            </span>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="h-4 w-4 accent-[var(--sage-deep)] cursor-pointer"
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

              <div className="space-y-1.5">
                <span className="block text-[11px] text-[var(--text-secondary)]">
                  Remind on days
                </span>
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
                          'flex h-8 min-w-[34px] flex-1 items-center justify-center rounded-lg border text-[11px] font-medium cursor-pointer transition-colors',
                          active
                            ? 'border-[var(--rose-deep)] bg-[var(--rose-soft)] text-[var(--rose-deep)]'
                            : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-muted)]'
                        )}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Color & Icon */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Palette tint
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
                        ? 'scale-110 border-[var(--text-strong)] ring-2 ring-[var(--border-warm)]'
                        : 'border-white/70 hover:scale-105'
                    )}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Botanical icon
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
                      'flex h-9 w-full items-center justify-center rounded-lg border transition-colors cursor-pointer',
                      selected
                        ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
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
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {initialHabit ? 'Save changes' : 'Create habit'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
