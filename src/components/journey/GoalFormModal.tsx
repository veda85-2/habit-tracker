import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  HABIT_CATEGORIES,
  SKILL_DOMAINS,
  type Goal,
  type GoalDraft,
  type GoalHorizon,
  type GoalPriority,
  type Habit,
  type HabitCategory,
  type SkillDomain,
} from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { InputField, TextAreaField } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface GoalFormModalProps {
  open: boolean;
  onClose: () => void;
  initialGoal?: Goal | null;
  habits: Habit[];
  onSave: (draft: GoalDraft) => Promise<void> | void;
}

export function GoalFormModal({
  open,
  onClose,
  initialGoal,
  habits,
  onSave,
}: GoalFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('short-term');
  const [category, setCategory] = useState<HabitCategory>('Personal Development');
  const [skillDomain, setSkillDomain] = useState<SkillDomain>('Discipline');
  const [priority, setPriority] = useState<GoalPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [targetValue, setTargetValue] = useState<number>(10);
  const [currentValue, setCurrentValue] = useState<number>(0);
  const [unit, setUnit] = useState('chapters');
  const [personalReward, setPersonalReward] = useState('');
  const [linkedHabitIds, setLinkedHabitIds] = useState<string[]>([]);
  const [milestones, setMilestones] = useState<
    Array<{ id?: string; title: string; completed?: boolean }>
  >([]);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialGoal) {
      setTitle(initialGoal.title);
      setDescription(initialGoal.description ?? '');
      setHorizon(initialGoal.horizon);
      setCategory(initialGoal.category);
      setSkillDomain(initialGoal.skillDomain);
      setPriority(initialGoal.priority);
      setDeadline(initialGoal.deadline ?? '');
      setTargetValue(initialGoal.targetValue);
      setCurrentValue(initialGoal.currentValue);
      setUnit(initialGoal.unit);
      setPersonalReward(initialGoal.personalReward ?? '');
      setLinkedHabitIds(initialGoal.linkedHabitIds);
      setMilestones(
        initialGoal.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          completed: m.completed,
        }))
      );
    } else {
      setTitle('');
      setDescription('');
      setHorizon('short-term');
      setCategory('Academics');
      setSkillDomain('Discipline');
      setPriority('medium');
      setDeadline('');
      setTargetValue(10);
      setCurrentValue(0);
      setUnit('milestones');
      setPersonalReward('');
      setLinkedHabitIds([]);
      setMilestones([]);
    }
    setNewMilestoneTitle('');
    setError('');
    setSaving(false);
  }, [open, initialGoal]);

  const addMilestone = () => {
    const trimmed = newMilestoneTitle.trim();
    if (!trimmed) return;
    setMilestones((prev) => [...prev, { title: trimmed, completed: false }]);
    setNewMilestoneTitle('');
  };

  const toggleLinkedHabit = (id: string) => {
    setLinkedHabitIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a goal title.');
      return;
    }
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      setError('Target value must be greater than zero.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        horizon,
        category,
        skillDomain,
        priority,
        deadline: deadline || undefined,
        targetValue: Math.max(1, targetValue),
        currentValue: Math.max(0, currentValue),
        unit: unit.trim() || '%',
        personalReward: personalReward.trim() || undefined,
        linkedHabitIds,
        milestones,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const activeHabits = habits.filter((h) => !h.archived);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialGoal ? 'Refine goal' : 'Set a meaningful goal'}
      subtitle="Break bigger ambitions into clear steps with honest pacing."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField
          label="Goal title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          placeholder="e.g., Build embedded PCB telemetry module"
          error={error}
          maxLength={140}
        />

        <TextAreaField
          label="Why this matters (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="min-h-[64px]"
        />

        {/* Horizon & Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[var(--text-secondary)]">
              Timeframe
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['short-term', 'long-term'] as GoalHorizon[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizon(h)}
                  className={cn(
                    'rounded-2xl border py-2 text-xs font-semibold capitalize cursor-pointer',
                    horizon === h
                      ? 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                      : 'border-[var(--border-warm)] text-[var(--text-secondary)]'
                  )}
                >
                  {h.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[var(--text-secondary)]">
              Priority
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['high', 'medium', 'low'] as GoalPriority[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={cn(
                    'rounded-2xl border py-2 text-xs font-semibold capitalize cursor-pointer',
                    priority === p
                      ? p === 'high'
                        ? 'border-[#FF686B] bg-[var(--coral-soft)] text-[var(--coral-deep)]'
                        : 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                      : 'border-[var(--border-warm)] text-[var(--text-secondary)]'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category, Skill Domain & Deadline */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="goal-cat" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Category
            </label>
            <select
              id="goal-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as HabitCategory)}
              className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-strong)]"
            >
              {HABIT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="goal-domain" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Skill focus
            </label>
            <select
              id="goal-domain"
              value={skillDomain}
              onChange={(e) => setSkillDomain(e.target.value as SkillDomain)}
              className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-strong)]"
            >
              {SKILL_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <InputField
            label="Target deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </div>

        {/* Numeric Progress & Units */}
        <div className="grid grid-cols-3 gap-3">
          <InputField
            label="Current"
            type="number"
            min={0}
            value={currentValue}
            onChange={(e) => setCurrentValue(Number(e.target.value))}
          />
          <InputField
            label="Target"
            type="number"
            min={1}
            value={targetValue}
            onChange={(e) => setTargetValue(Number(e.target.value))}
          />
          <InputField
            label="Unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="pages, hours, sets"
          />
        </div>

        {/* Personal Reward */}
        <InputField
          label="Personal reward (optional)"
          value={personalReward}
          onChange={(e) => setPersonalReward(e.target.value)}
          placeholder="e.g., Boba tea & studio Ghibli night"
          maxLength={240}
        />

        {/* Milestones */}
        <div className="space-y-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 p-3.5">
          <span className="block text-xs font-semibold text-[var(--text-strong)]">
            Checkpoints &amp; milestones (+50 XP each)
          </span>
          {milestones.length > 0 && (
            <ul className="space-y-1.5">
              {milestones.map((m, idx) => (
                <li
                  key={m.id ?? `${m.title}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-strong)]"
                >
                  <span className="truncate">{m.title}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setMilestones((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Remove milestone ${m.title}`}
                    className="text-[var(--text-muted)] hover:text-[#D93D43] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMilestone();
                }
              }}
              placeholder="Add a milestone..."
              className="flex-1 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-strong)]"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={addMilestone}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Add
            </Button>
          </div>
        </div>

        {/* Linked Habits */}
        {activeHabits.length > 0 && (
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[var(--text-secondary)]">
              Link supporting habits
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeHabits.map((h) => {
                const selected = linkedHabitIds.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => toggleLinkedHabit(h.id)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                      selected
                        ? 'border-[#762BEE] bg-[#762BEE] text-[#FFF9FC]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                    )}
                  >
                    {h.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-warm)]">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={saving}>
            {initialGoal ? 'Save goal' : 'Create goal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
