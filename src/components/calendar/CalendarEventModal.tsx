import { useEffect, useState, type FormEvent } from 'react';
import type {
  CalendarEvent,
  CalendarEventColor,
  CalendarEventDraft,
  CalendarItemKind,
  Habit,
} from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { InputField, TextAreaField } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface CalendarEventModalProps {
  open: boolean;
  onClose: () => void;
  defaultDate: string;
  initialEvent?: CalendarEvent | null;
  habits: Habit[];
  onSave: (draft: CalendarEventDraft) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
}

const KIND_OPTIONS: { value: CalendarItemKind; label: string }[] = [
  { value: 'task', label: 'Task' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'event', label: 'Event' },
];

const EVENT_COLORS: { id: CalendarEventColor; label: string; hex: string }[] = [
  { id: 'violet', label: 'Electric Violet', hex: '#762BEE' },
  { id: 'coral', label: 'Sunset Coral', hex: '#FF686B' },
  { id: 'lavender', label: 'Lavender', hex: '#C2A3FF' },
  { id: 'indigo', label: 'Deep Indigo', hex: '#4B3294' },
  { id: 'mint', label: 'Periwinkle', hex: '#8B79F2' },
];

export function CalendarEventModal({
  open,
  onClose,
  defaultDate,
  initialEvent,
  habits,
  onSave,
  onDelete,
}: CalendarEventModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [kind, setKind] = useState<CalendarItemKind>('task');
  const [color, setColor] = useState<CalendarEventColor>('violet');
  const [linkedHabitId, setLinkedHabitId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialEvent) {
      setTitle(initialEvent.title);
      setNotes(initialEvent.notes ?? '');
      setDate(initialEvent.date);
      setStartTime(initialEvent.startTime ?? '');
      setEndTime(initialEvent.endTime ?? '');
      setKind(initialEvent.kind);
      setColor(initialEvent.color);
      setLinkedHabitId(initialEvent.linkedHabitId ?? '');
    } else {
      setTitle('');
      setNotes('');
      setDate(defaultDate);
      setStartTime('16:00');
      setEndTime('');
      setKind('task');
      setColor('violet');
      setLinkedHabitId('');
    }
    setError('');
    setSaving(false);
  }, [open, initialEvent, defaultDate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        notes: notes.trim() || undefined,
        date,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
        kind,
        color,
        linkedHabitId: linkedHabitId || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialEvent ? 'Edit schedule item' : 'Add to calendar'}
      subtitle="Plan tasks, deadlines, or timed blocks alongside your daily habits."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField
          label="Title"
          placeholder="e.g., Network Analysis revision"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          error={error}
          maxLength={120}
        />

        {/* Type Selector */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
            Type
          </span>
          <div className="grid grid-cols-3 gap-2">
            {KIND_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setKind(opt.value);
                  if (!initialEvent && opt.value === 'deadline') {
                    setColor('coral');
                  }
                }}
                className={cn(
                  'rounded-2xl border py-2 text-xs font-semibold transition-colors cursor-pointer',
                  kind === opt.value
                    ? 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                    : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <InputField
            label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <InputField
            label="Start time"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <InputField
            label="End time"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
              Timeline color
            </span>
            <div className="flex items-center gap-2">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  aria-label={c.label}
                  style={{ backgroundColor: c.hex }}
                  className={cn(
                    'h-7 w-7 rounded-full border-2 cursor-pointer transition-transform',
                    color === c.id
                      ? 'scale-110 border-[#211441] ring-2 ring-[#762BEE]/35'
                      : 'border-white/75'
                  )}
                />
              ))}
            </div>
          </div>

          {habits.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="event-linked-habit"
                className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]"
              >
                Link habit (optional)
              </label>
              <select
                id="event-linked-habit"
                value={linkedHabitId}
                onChange={(e) => setLinkedHabitId(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-strong)]"
              >
                <option value="">None</option>
                {habits
                  .filter((h) => !h.archived)
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.title}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>

        <TextAreaField
          label="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Topics, links, or reminders..."
          rows={2}
          className="min-h-[64px]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-warm)]">
          {initialEvent && onDelete ? (
            <Button
              variant="rose"
              size="sm"
              onClick={async () => {
                await onDelete();
                onClose();
              }}
            >
              Delete
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              {initialEvent ? 'Save changes' : 'Add'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
