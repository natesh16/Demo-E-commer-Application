"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/** Theme-aware axis/tooltip styling shared by every admin chart. */
const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" } as const;
const GRID = "var(--border)";
const PALETTE = ["#6366f1", "#db2777", "#14b8a6", "#f59e0b", "#38bdf8", "#8b5cf6", "#ef4444", "#22c55e"];

function toNum(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function RevenueChart({
  data,
  valueKey = "revenue",
  label = "Revenue",
  formatValue = (value: number) => value.toLocaleString("en-IN"),
  height = 260,
}: {
  data: { label: string; [key: string]: string | number }[];
  valueKey?: string;
  label?: string;
  formatValue?: (value: number) => string;
  height?: number;
}) {
  return (
    <div style={{ width: "100%", height }} role="img" aria-label={`${label} chart`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={56} />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              fontSize: 12,
            }}
            formatter={(value) => [formatValue(toNum(value)), label]}
          />
          <Area
            type="monotone"
            dataKey={valueKey}
            stroke="#6366f1"
            strokeWidth={2.5}
            fill="url(#areaFill)"
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarSeries({
  data,
  bars,
  height = 260,
  formatValue = (value: number) => value.toLocaleString("en-IN"),
}: {
  data: { label: string; [key: string]: string | number }[];
  bars: { key: string; name: string; color?: string }[];
  height?: number;
  formatValue?: (value: number) => string;
}) {
  return (
    <div style={{ width: "100%", height }} role="img" aria-label="Bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={56} />
          <Tooltip
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }}
            formatter={(value) => formatValue(toNum(value))}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {bars.map((bar, index) => (
            <Bar key={bar.key} dataKey={bar.key} name={bar.name} fill={bar.color ?? PALETTE[index % PALETTE.length]} radius={[4, 4, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({
  data,
  height = 240,
  formatValue = (value: number) => value.toLocaleString("en-IN"),
}: {
  data: { name: string; value: number }[];
  height?: number;
  formatValue?: (value: number) => string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div style={{ width: "100%", maxWidth: 240, height }} role="img" aria-label="Distribution chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="none">
              {data.map((_, index) => (
                <Cell key={index} fill={PALETTE[index % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }}
              formatter={(value) => formatValue(toNum(value))}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-1.5 text-xs">
        {data.map((item, index) => (
          <li key={item.name} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: PALETTE[index % PALETTE.length] }} aria-hidden />
              <span className="truncate text-muted-foreground">{item.name}</span>
            </span>
            <span className="font-semibold tabular-nums">{total > 0 ? `${Math.round((item.value / total) * 100)}%` : "0%"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
