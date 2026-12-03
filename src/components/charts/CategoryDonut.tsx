"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCents } from "@/lib/money";
import { slotVar } from "@/lib/types";
import type { CategorySlice } from "@/lib/insights";

/**
 * Part-to-whole at a glance. Capped at six segments — a donut can't be read
 * past that, so the tail folds into "Other" rather than growing new colors.
 * Every value is also printed in the legend beside its swatch, so nothing here
 * depends on telling two hues apart.
 */
const MAX_SEGMENTS = 6;

type Segment = { id: string; name: string; color: string; cents: number; share: number };

function fold(slices: CategorySlice[]): Segment[] {
  if (slices.length <= MAX_SEGMENTS) return slices;

  const head = slices.slice(0, MAX_SEGMENTS - 1);
  const tail = slices.slice(MAX_SEGMENTS - 1);
  const cents = tail.reduce((sum, s) => sum + s.cents, 0);
  const share = tail.reduce((sum, s) => sum + s.share, 0);

  return [...head, { id: "__other", name: `Other (${tail.length})`, color: "gray", cents, share }];
}

export function CategoryDonut({
  slices,
  totalCents,
}: {
  slices: CategorySlice[];
  totalCents: number;
}) {
  const segments = fold(slices);

  if (segments.length === 0) {
    return (
      <div className="card p-5">
        <h2 className="font-semibold">Where it went</h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Nothing logged this month yet.</p>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <h2 className="font-semibold">Where it went</h2>

      <div className="mt-2 flex flex-col items-center gap-4 sm:flex-row">
        <div className="relative h-[190px] w-[190px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={segments}
                dataKey="cents"
                nameKey="name"
                innerRadius="62%"
                outerRadius="100%"
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
                isAnimationActive={false}
                stroke="var(--surface-1)"
                strokeWidth={2}
              >
                {segments.map((segment) => (
                  <Cell key={segment.id} fill={slotVar(segment.color)} />
                ))}
              </Pie>
              <Tooltip
                cursor={false}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const segment = payload[0].payload as Segment;
                  return (
                    <div className="card px-3 py-2 text-sm shadow-lg">
                      <div className="font-medium">{segment.name}</div>
                      <div className="tabular text-[var(--text-secondary)]">
                        {formatCents(segment.cents)} · {Math.round(segment.share * 100)}%
                      </div>
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Hero figure sits in the hole — the total the ring adds up to. */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px] tracking-wide text-[var(--text-secondary)] uppercase">
              Spent
            </span>
            <span className="text-xl font-semibold tracking-tight">
              {formatCents(totalCents, { cents: false })}
            </span>
          </div>
        </div>

        <ul className="w-full min-w-0 flex-1 space-y-1.5">
          {segments.map((segment) => (
            <li key={segment.id} className="flex items-center gap-2.5 text-sm">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: slotVar(segment.color) }}
              />
              <span className="min-w-0 flex-1 truncate">{segment.name}</span>
              <span className="tabular shrink-0 text-[var(--text-secondary)]">
                {formatCents(segment.cents, { cents: false })}
              </span>
              <span className="tabular w-9 shrink-0 text-right text-[var(--text-muted)]">
                {Math.round(segment.share * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
