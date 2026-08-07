import { formatCents } from "@/lib/money";
import type { Alert } from "@/lib/insights";

/**
 * Status colors always ship with an icon and a text label, never color alone —
 * two of the four status hues sit below 3:1 on the light surface by design.
 */
const TONE = {
  over: { color: "var(--status-critical)", icon: "!", label: "Over" },
  pace: { color: "var(--status-warning)", icon: "▲", label: "Running hot" },
} as const;

export function Alerts({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="card flex items-center gap-3 p-4">
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ background: "var(--status-good)" }}
        >
          ✓
        </span>
        <p className="text-sm">
          <span className="font-medium">Nothing overspent.</span>{" "}
          <span className="text-[var(--text-secondary)]">
            Every category with a budget is on track.
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <h2 className="font-semibold">Watch these</h2>
      <ul className="mt-3 space-y-3">
        {alerts.map((alert) => {
          const tone = TONE[alert.level];
          return (
            <li key={alert.categoryId} className="flex items-start gap-3">
              <span
                aria-hidden
                className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ background: tone.color }}
              >
                {tone.icon}
              </span>
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">{alert.category}</span>
                  <span style={{ color: tone.color }} className="text-xs font-medium">
                    {tone.label}
                  </span>
                </div>
                <p className="text-[var(--text-secondary)]">
                  {formatCents(alert.spentCents, { cents: false })} of{" "}
                  {formatCents(alert.budgetCents, { cents: false })}
                  {alert.budgetIsImplicit ? " (your 3-month average)" : ""} — {alert.message}
                  {alert.level === "pace"
                    ? `, about ${formatCents(alert.projectedCents, { cents: false })} by month end`
                    : ""}
                  .
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
