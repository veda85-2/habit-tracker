import { useMemo, useState } from 'react';
import { Award, Flame, Plus, Quote, Sparkles, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { useApp } from '../contexts/AppContext';
import {
  calculateOverallStreaks,
  getCategoryBreakdown,
  getHabitAnalyticsList,
  getRecentDaysTrend,
} from '../services/analyticsService';
import { cn } from '../utils/cn';
import { CATEGORY_DEFAULT_COLOR, HABIT_COLOR_TOKENS, getHabitIconComponent } from '../utils/colors';
import { getDailyQuote } from '../utils/quotes';

export function AnalyticsPage() {
  const { habits, completions, resetDemoWorkspace } = useApp();
  const [range, setRange] = useState<'7d' | '30d'>('7d');

  const dailyQuote = useMemo(() => getDailyQuote(new Date()), []);

  const trendData = useMemo(
    () => getRecentDaysTrend(habits, completions, range === '7d' ? 7 : 30),
    [habits, completions, range]
  );

  const overallStreaks = useMemo(
    () => calculateOverallStreaks(habits, completions),
    [habits, completions]
  );

  const habitItems = useMemo(
    () => getHabitAnalyticsList(habits, completions),
    [habits, completions]
  );

  const categories = useMemo(
    () => getCategoryBreakdown(habits, completions),
    [habits, completions]
  );

  const overallRate = useMemo(() => {
    const totals = habitItems.reduce(
      (acc, item) => ({
        scheduled: acc.scheduled + item.scheduledDays,
        completed: acc.completed + item.completedDays,
      }),
      { scheduled: 0, completed: 0 }
    );
    return totals.scheduled === 0
      ? 0
      : Math.round((totals.completed / totals.scheduled) * 100);
  }, [habitItems]);

  const totalCheckIns = completions.length;

  if (habits.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            Insights &amp; consistency
          </h1>
        </div>

        <EmptyState
          title="Insights bloom once habits begin"
          description="Create at least one habit or restore the demo workspace to explore real consistency trends, category balance, and streak records."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link to="/habits">
                <Button variant="primary" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Plant your first habit
                </Button>
              </Link>
              <Button variant="secondary" size="sm" onClick={resetDemoWorkspace}>
                Restore demo data
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            Insights &amp; consistency
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Calculated directly from scheduled days and start dates.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-1 self-start">
          <button
            type="button"
            onClick={() => setRange('7d')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              range === '7d'
                ? 'bg-[var(--bg-card)] text-[var(--text-strong)]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            Last 7 days
          </button>
          <button
            type="button"
            onClick={() => setRange('30d')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              range === '30d'
                ? 'bg-[var(--bg-card)] text-[var(--text-strong)]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            Last 30 days
          </button>
        </div>
      </div>

      {/* Subtle Editorial Daily Reflection Quote */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-warm)]/80 bg-[var(--bg-subtle)]/40 px-4 py-3 text-xs sm:text-sm">
        <Quote className="h-4 w-4 shrink-0 text-[var(--rose-deep)] mt-0.5" />
        <p className="italic text-[var(--text-secondary)]">
          “{dailyQuote.text}” <span className="not-italic text-[var(--text-muted)]">— {dailyQuote.author}</span>
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[var(--sage-deep)] text-xs font-medium">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Overall rate</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            {overallRate}%
          </p>
          <p className="text-xs text-[var(--text-secondary)]">{totalCheckIns} total check-ins</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[var(--ochre-deep)] text-xs font-medium">
            <Flame className="h-3.5 w-3.5" />
            <span>Current streak</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            {overallStreaks.currentStreak}d
          </p>
          <p className="text-xs text-[var(--text-secondary)]">Active scheduled rhythm</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[var(--rose-deep)] text-xs font-medium">
            <Award className="h-3.5 w-3.5" />
            <span>Longest streak</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            {overallStreaks.longestStreak}d
          </p>
          <p className="text-xs text-[var(--text-secondary)]">Personal best run</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[var(--lavender-deep)] text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Perfect days</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            {overallStreaks.perfectDays}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">100% days completed</p>
        </Card>
      </div>

      {/* Completion Trend Chart */}
      <Card padding="md" className="space-y-4">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
            {range === '7d' ? 'Weekly' : 'Monthly'} completion trend
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Daily completion percentage across scheduled habits up to today.
          </p>
        </div>

        <div className="h-60 sm:h-68 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={180}>
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="bloomSageFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#A8B5A2" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#A8B5A2" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-warm)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                interval={range === '30d' ? 4 : 0}
                tick={{ fill: '#8E7E73', fontSize: 11 }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#8E7E73', fontSize: 11 }}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0]?.payload as (typeof trendData)[number] | undefined;
                  if (!item) return null;
                  return (
                    <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3.5 py-2.5 shadow-md text-xs">
                      <p className="font-medium text-[var(--text-strong)]">{item.label}</p>
                      <p className="mt-0.5 text-[var(--sage-deep)] font-semibold">
                        {item.completionRate}% ({item.completedCount}/{item.scheduledCount} habits)
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="completionRate"
                stroke="#6E8266"
                strokeWidth={2.2}
                fill="url(#bloomSageFill)"
                activeDot={{ r: 5, fill: '#6E8266', stroke: '#FFFDF9', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Category Breakdown + Most Consistent Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="md" className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
              Category breakdown
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Completion balance across your focus areas.
            </p>
          </div>

          {categories.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No category records yet.</p>
          ) : (
            <div className="space-y-3.5">
              {categories.map((cat) => {
                const colorKey = CATEGORY_DEFAULT_COLOR[cat.category];
                const token = HABIT_COLOR_TOKENS[colorKey];
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text-strong)] truncate">
                        {cat.category}
                      </span>
                      <span className="shrink-0 text-[var(--text-secondary)]">
                        {cat.completionRate}% ({cat.completedCount}/{cat.scheduledCount})
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${cat.completionRate}%`,
                          backgroundColor: token.chartFill,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card padding="md" className="lg:col-span-7 space-y-4">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
              Most consistent habits
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Ranked by completion percentage since each habit’s start date.
            </p>
          </div>

          <div className="space-y-2.5">
            {habitItems.map((item) => {
              const Icon = getHabitIconComponent(item.habit.icon);
              const token = HABIT_COLOR_TOKENS[item.habit.color];
              return (
                <div
                  key={item.habit.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      style={{
                        backgroundColor: token.softBg,
                        color: token.text,
                        borderColor: token.border,
                      }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-[var(--text-strong)] truncate">
                          {item.habit.title}
                        </p>
                        {item.habit.archived && <Badge color="espresso">Archived</Badge>}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {item.completedDays} of {item.scheduledDays} scheduled · Current{' '}
                        {item.currentStreak}d · Best {item.longestStreak}d
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <div className="w-24 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.completionRate}%`,
                          backgroundColor: token.chartFill,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-editorial text-base font-semibold text-[var(--text-strong)]">
                      {item.completionRate}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
