import { formatCents } from "@/lib/money";
import { slotVar } from "@/lib/types";
import type { Slice } from "@/lib/insights";

/**
 * Part-to-whole across payment methods as one horizontal stacked bar — a
 * better read than a second donut, and it answers "which card is carrying
 * this month" in one glance. Segments are separated by a 2px surface gap
 * rather than a border.
 */
export function AccountBar({ slices }: { slices: Slice[] }) {
  if (slices.length === 0) return null;

  return (
    <div className="card p-5">
      <h2 className="font-semibold">By card</h2>

      <div className="mt-3 flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
        {slices.map((slice) => (
          <div
            key={slice.id}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{
              width: `${Math.max(slice.share * 100, 1)}%`,
              background: slotVar(slice.color),
            }}
            title={`${slice.name}: ${formatCents(slice.cents)}`}
          />
        ))}
      </div>

      <ul className="mt-3 space-y-1.5">
        {slices.map((slice) => (
          <li key={slice.id} className="flex items-center gap-2.5 text-sm">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: slotVar(slice.color) }}
            />
            <span className="min-w-0 flex-1 truncate">{slice.name}</span>
            <span className="tabular shrink-0 text-[var(--text-secondary)]">
              {formatCents(slice.cents, { cents: false })}
            </span>
            <span className="tabular w-9 shrink-0 text-right text-[var(--text-muted)]">
              {Math.round(slice.share * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
