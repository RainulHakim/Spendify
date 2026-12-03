import { formatCents } from "@/lib/money";

function Tile({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  tone?: "neutral" | "good" | "critical";
}) {
  const color =
    tone === "good"
      ? "var(--success-text)"
      : tone === "critical"
        ? "var(--status-critical)"
        : "var(--text-primary)";

  return (
    <div className="card px-4 py-3.5">
      <div className="text-xs font-medium tracking-wide text-[var(--text-secondary)] uppercase">
        {label}
      </div>
      {/* Proportional figures: tabular-nums makes large numbers look loose. */}
      <div className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl" style={{ color }}>
        {value}
      </div>
      {sub ? <div className="mt-1 text-xs text-[var(--text-secondary)]">{sub}</div> : null}
    </div>
  );
}

export function StatTiles({
  spentCents,
  incomeCents,
  netCents,
  spendChange,
  spendChangeLabel,
  daysLeft,
  isCurrentMonth,
}: {
  spentCents: number;
  incomeCents: number;
  netCents: number;
  spendChange: number | null;
  spendChangeLabel: string;
  daysLeft: number;
  isCurrentMonth: boolean;
}) {
  const changeLabel =
    spendChange === null
      ? "no prior month to compare"
      : `${spendChange >= 0 ? "↑" : "↓"} ${Math.abs(Math.round(spendChange * 100))}% ${spendChangeLabel}`;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        label="Spent"
        value={formatCents(spentCents, { cents: false })}
        sub={
          <span
            style={{
              color: spendChange !== null && spendChange > 0 ? "var(--status-critical)" : undefined,
            }}
          >
            {changeLabel}
          </span>
        }
      />
      <Tile label="Income" value={formatCents(incomeCents, { cents: false })} />
      <Tile
        label="Net"
        value={`${netCents < 0 ? "−" : ""}${formatCents(Math.abs(netCents), { cents: false })}`}
        tone={netCents < 0 ? "critical" : "good"}
        sub={netCents < 0 ? "spending more than you took in" : "you're in the black"}
      />
      <Tile
        label={isCurrentMonth ? "Days left" : "Transactions"}
        value={isCurrentMonth ? String(daysLeft) : "—"}
        sub={isCurrentMonth ? "in this month" : "past month"}
      />
    </div>
  );
}
