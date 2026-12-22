import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import type { DashboardTrendPoint } from '@idesk/shared';
import { ArrowRight, CheckCircle2, Clock, FolderOpen, Layers } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { fetchDashboardSummary } from '../services/dashboard.service';

function formatShortDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(y, m - 1, d));
}

function RequestTrendLineChart({ data }: { data: DashboardTrendPoint[] }) {
  const width = 640;
  const height = 220;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    4,
    ...data.flatMap((d) => [d.created, d.resolved]),
  );

  const xFor = (idx: number) =>
    data.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (data.length - 1)) * plotW;

  const yFor = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  const createdPoints = data
    .map((d, i) => `${xFor(i)},${yFor(d.created)}`)
    .join(' ');
  const resolvedPoints = data
    .map((d, i) => `${xFor(i)},${yFor(d.resolved)}`)
    .join(' ');

  const yTicks = [0, Math.ceil(maxVal / 2), maxVal];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-800" />
          Created
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Resolved
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Request activity over the last 7 days"
      >
        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.25"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={createdPoints}
        />
        <polyline
          fill="none"
          stroke="#059669"
          strokeWidth="2.25"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={resolvedPoints}
        />

        {data.map((d, i) => {
          const x = xFor(i);
          return (
            <g key={d.date}>
              <circle
                cx={x}
                cy={yFor(d.created)}
                r="3.5"
                fill="#1e293b"
                stroke="#ffffff"
                strokeWidth="1.5"
              >
                <title>{`${formatShortDay(d.date)}: ${d.created} created`}</title>
              </circle>
              <circle
                cx={x}
                cy={yFor(d.resolved)}
                r="3.5"
                fill="#059669"
                stroke="#ffffff"
                strokeWidth="1.5"
              >
                <title>{`${formatShortDay(d.date)}: ${d.resolved} resolved`}</title>
              </circle>
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {formatShortDay(d.date)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: fetchDashboardSummary,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Failed to load dashboard summary.
      </div>
    );
  }

  const stats = [
    { label: 'Total Requests', value: data.counts.total, icon: Layers },
    { label: 'Open', value: data.counts.open, icon: FolderOpen },
    { label: 'In Progress', value: data.counts.inProgress, icon: Clock },
    { label: 'Resolved', value: data.counts.resolved, icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of service request volume and status distribution.
          </p>
        </div>
        <Button asChild size="sm">
          <Link to="/requests">
            View Requests
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {data.trend && data.trend.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Request Activity (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <RequestTrendLineChart data={data.trend} />
          </CardContent>
        </Card>
      )}

      {data.byPriority && (
        <Card>
          <CardHeader>
            <CardTitle>By Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((p) => (
                <div
                  key={p}
                  className="rounded-md border border-border bg-secondary/40 p-3"
                >
                  <p className="text-xs font-medium text-muted-foreground">
                    {p}
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    {data.byPriority?.[p] ?? 0}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
