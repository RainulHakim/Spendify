"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCents, formatCentsShort } from "@/lib/money";

/**
 * Cumulative spend through the month, against the same month-to-date curve
 * from last month. Emphasis form: this month carries the accent hue, last
 * month is context gray. One y-axis, same units — never a second scale.
 */
export function SpendPace({
  current,
  previous,
  totalDays,
  currentLabel,
  previousLabel,
}: {
  current: { day: number; cents: number }[];
  previous: { day: number; cents: number }[];
  totalDays: number;
  currentLabel: string;
  previousLabel: string;
}) {
  const prevByDay = new Map(previous.map((p) => [p.day, p.cents]));
  const currByDay = new Map(current.map((p) => [p.day, p.cents]));

  const data = Array.from({ length: totalDays }, (_, i) => {
    const day = i + 1;
    return {
      day,
      current: currByDay.has(day) ? (currByDay.get(day) as number) / 100 : null,
      previous: prevByDay.has(day) ? (prevByDay.get(day) as number) / 100 : null,
    };
  });

  const hasData = current.length > 0 || previous.length > 0;

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-semibold">Pace</h2>
        <ul className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded bg-[var(--series-blue)]" />
            {currentLabel}
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded bg-[var(--series-gray)]" />
            {previousLabel}
          </li>
        </ul>
      </div>

      {hasData ? (
        // Height includes the x-axis band so the card never scrolls internally.
        <div className="mt-3 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid stroke="var(--gridline)" strokeWidth={1} vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "var(--baseline)" }}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={(value: number) => formatCentsShort(value * 100)}
              />
              <Tooltip
                cursor={{ stroke: "var(--baseline)", strokeWidth: 1 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="card px-3 py-2 text-sm shadow-lg">
                      <div className="mb-1 font-medium">Day {label}</div>
                      {payload.map((entry) => (
                        <div key={entry.dataKey as string} className="flex items-center gap-2">
                          <span
                            aria-hidden
                            className="size-2 rounded-full"
                            style={{ background: entry.stroke }}
                          />
                          <span className="text-[var(--text-secondary)]">
                            {entry.dataKey === "current" ? currentLabel : previousLabel}
                          </span>
                          <span className="tabular ml-auto">
                            {formatCents(Number(entry.value) * 100, { cents: false })}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="previous"
                stroke="var(--series-gray)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface-1)" }}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="current"
                stroke="var(--series-blue)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface-1)" }}
                connectNulls
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Log a few entries and your spending curve shows up here.
        </p>
      )}
    </div>
  );
}
