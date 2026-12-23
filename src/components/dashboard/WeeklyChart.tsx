import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface WeeklyChartDatum {
  date: string;
  label: string;
  fullDate: string;
  completionRate: number;
  completedCount: number;
  scheduledCount: number;
  isFuture: boolean;
}

interface WeeklyChartProps {
  data: WeeklyChartDatum[];
  selectedDateKey?: string;
}

export function WeeklyChart({ data, selectedDateKey }: WeeklyChartProps) {
  const hasAnyScheduled = data.some((d) => d.scheduledCount > 0 && !d.isFuture);

  if (!hasAnyScheduled) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 px-4 text-center">
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Schedule habits for this week to see your daily completion rhythm here.
        </p>
      </div>
    );
  }

  return (
    <div className="h-48 sm:h-52 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={160}>
        <BarChart data={data} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-warm)" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#75655A', fontSize: 11 }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#8E7E73', fontSize: 11 }}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            cursor={{ fill: 'rgba(232, 222, 209, 0.35)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const datum = payload[0]?.payload as WeeklyChartDatum | undefined;
              if (!datum) return null;
              return (
                <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 shadow-md text-xs">
                  <p className="font-medium text-[var(--text-strong)]">{datum.fullDate}</p>
                  {datum.isFuture ? (
                    <p className="mt-0.5 text-[var(--text-muted)]">
                      {datum.scheduledCount} scheduled · Upcoming
                    </p>
                  ) : (
                    <p className="mt-0.5 text-[var(--sage-deep)] font-medium">
                      {datum.completionRate}% ({datum.completedCount}/{datum.scheduledCount})
                    </p>
                  )}
                </div>
              );
            }}
          />
          <Bar dataKey="completionRate" radius={[8, 8, 4, 4]} maxBarSize={32}>
            {data.map((entry) => {
              const fill = entry.isFuture
                ? '#ECE4D8'
                : entry.date === selectedDateKey
                  ? '#55664F'
                  : entry.completionRate === 100
                    ? '#889C80'
                    : entry.completionRate > 0
                      ? '#A8B5A2'
                      : '#DDB7B1';
              return <Cell key={entry.date} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
