import { useMemo, useState } from 'react';
import { Award, Flame, Plus, Sparkles, TrendingUp } from 'lucide-react';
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
import { useAuth } from '../contexts/AuthContext';
import {
  calculateOverallStreaks,
  getCategoryBreakdown,
  getHabitAnalyticsList,
  getRecentDaysTrend,
} from '../services/analyticsService';
import { cn } from '../utils/cn';
import { CATEGORY_DEFAULT_COLOR, HABIT_COLOR_TOKENS, getHabitIconComponent } from '../utils/colors';
import { fromDateKey } from '../utils/date';

export function AnalyticsPage() {
  const { habits, completions, todayKey, resetDemoWorkspace } = useApp();
  const { supabaseConfigured } = useAuth();
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const referenceDate = useMemo(() => fromDateKey(todayKey), [todayKey]);

  const trendData = useMemo(
    () => getRecentDaysTrend(habits, completions, range === '7d' ? 7 : 30, referenceDate),
    [habits, completions, range, referenceDate]
  );

  const overallStreaks = useMemo(
    () => calculateOverallStreaks(habits, completions, referenceDate),
    [habits, completions, referenceDate]
  );

  const habitItems = useMemo(
    () => getHabitAnalyticsList(habits, completions, referenceDate),
    [habits, completions, referenceDate]
  );

  const categories = useMemo(
    () => getCategoryBreakdown(habits, completions, referenceDate),
    [habits, completions, referenceDate]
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
          <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[var(--text-strong)]">
            Insights
          </h1>
        </div>

        <EmptyState
          title="Insights grow as you check off habits"
          description="Add a daily habit or restore the sample workspace to see trends, streaks, and category balance."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link to="/habits">
                <Button variant="primary" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Add your first habit
                </Button>
              </Link>
              {!supabaseConfigured && (
                <Button variant="secondary" size="sm" onClick={resetDemoWorkspace}>
                  Load sample data
                </Button>
              )}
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
          <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[var(--text-strong)]">
            Insights
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Calculated live from your scheduled days and check-ins.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-1 self-start">
          <button
            type="button"
            onClick={() => setRange('7d')}
            className={cn(
              'rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
              range === '7d'
                ? 'bg-[#762BEE] text-[#FFF9FC]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            7 days
          </button>
          <button
            type="button"
            onClick={() => setRange('30d')}
            className={cn(
              'rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
              range === '30d'
                ? 'bg-[#762BEE] text-[#FFF9FC]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            30 days
          </button>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[#762BEE] text-xs font-semibold">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Overall rate</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--text-strong)]">
            {overallRate}%
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {totalCheckIns} check-ins total
          </p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[#FF686B] text-xs font-semibold">
            <Flame className="h-3.5 w-3.5" />
            <span>Current streak</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--text-strong)]">
            {overallStreaks.currentStreak}d
          </p>
          <p className="text-xs text-[var(--text-secondary)]">Active consecutive days</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[var(--violet-deep)] text-xs font-semibold">
            <Award className="h-3.5 w-3.5" />
            <span>Longest streak</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--text-strong)]">
            {overallStreaks.longestStreak}d
          </p>
          <p className="text-xs text-[var(--text-secondary)]">Personal record</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-1.5 text-[#FF686B] text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Complete days</span>
          </div>
          <p className="mt-1.5 font-editorial text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--text-strong)]">
            {overallStreaks.perfectDays}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">100% scheduled done</p>
        </Card>
      </div>

      {/* Completion Trend Chart (CSS-token bound for Midnight Dark & Light surface contrast) */}
      <Card padding="md" className="space-y-4">
        <div>
          <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
            {range === '7d' ? 'Weekly' : 'Monthly'} rhythm
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Daily completion rate up to today.
          </p>
        </div>

        <div className="h-60 sm:h-68 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={180}>
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="bloomVioletFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#762BEE" stopOpacity={0.36} />
                  <stop offset="95%" stopColor="#762BEE" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-warm)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                interval={range === '30d' ? 4 : 0}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0]?.payload as (typeof trendData)[number] | undefined;
                  if (!item) return null;
                  return (
                    <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3.5 py-2.5 shadow-md text-xs">
                      <p className="font-bold text-[var(--text-strong)]">{item.label}</p>
                      <p className="mt-0.5 text-[#762BEE] font-bold">
                        {item.completionRate}% ({item.completedCount}/{item.scheduledCount})
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="completionRate"
                stroke="#762BEE"
                strokeWidth={2.5}
                fill="url(#bloomVioletFill)"
                activeDot={{ r: 5, fill: '#FF686B', stroke: '#FFF9FC', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Category Breakdown + Most Consistent Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="md" className="lg:col-span-5 space-y-4">
          <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
            Categories
          </h2>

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
                      <span className="font-semibold text-[var(--text-strong)] truncate">
                        {cat.category}
                      </span>
                      <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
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
          <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
            Consistency breakdown
          </h2>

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
                      }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-[var(--text-strong)] truncate">
                          {item.habit.title}
                        </p>
                        {item.habit.archived && <Badge color="indigo">Archived</Badge>}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {item.completedDays}/{item.scheduledDays} days · Current {item.currentStreak}d · Best{' '}
                        {item.longestStreak}d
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
                    <span className="w-10 text-right font-editorial text-base font-extrabold tabular-nums text-[var(--text-strong)]">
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
