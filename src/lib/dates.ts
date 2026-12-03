/**
 * Month boundaries have to be computed in *your* timezone, not the server's.
 * Vercel runs in UTC, so without this a purchase made at 8pm on the 31st
 * would land in the following month's totals.
 *
 * Set APP_TIMEZONE in .env.local to your IANA zone (e.g. America/Chicago).
 */
export const TZ = process.env.APP_TIMEZONE || "America/New_York";

type Parts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

/** Break an instant into its wall-clock parts in a given timezone. */
export function zonedParts(date: Date, tz: string = TZ): Parts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const out: Record<string, number> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== "literal") out[part.type] = parseInt(part.value, 10);
  }

  return {
    year: out.year,
    month: out.month,
    day: out.day,
    // Some engines render midnight as hour 24 under hour12:false.
    hour: out.hour % 24,
    minute: out.minute,
    second: out.second,
  };
}

function offsetMs(date: Date, tz: string): number {
  const p = zonedParts(date, tz);
  const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asIfUtc - date.getTime();
}

/**
 * Convert a wall-clock time in `tz` to the true UTC instant.
 * Runs the offset lookup twice so DST transition days resolve correctly.
 */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  tz: string = TZ,
): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute, second);
  let ts = guess - offsetMs(new Date(guess), tz);
  ts = guess - offsetMs(new Date(ts), tz);
  return new Date(ts);
}

export type MonthKey = { year: number; month: number };

export function currentMonth(now: Date = new Date(), tz: string = TZ): MonthKey {
  const p = zonedParts(now, tz);
  return { year: p.year, month: p.month };
}

export function addMonths({ year, month }: MonthKey, delta: number): MonthKey {
  const zero = year * 12 + (month - 1) + delta;
  return { year: Math.floor(zero / 12), month: (zero % 12) + 1 };
}

/** Half-open range [start, end) covering the month, in real UTC instants. */
export function monthRange(key: MonthKey, tz: string = TZ): { start: Date; end: Date } {
  const next = addMonths(key, 1);
  return {
    start: zonedTimeToUtc(key.year, key.month, 1, 0, 0, 0, tz),
    end: zonedTimeToUtc(next.year, next.month, 1, 0, 0, 0, tz),
  };
}

export function daysInMonth({ year, month }: MonthKey): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * How far through the month we are, in your timezone. For a past month this
 * is the full month, which makes the pace projection collapse to plain totals.
 */
export function monthProgress(key: MonthKey, now: Date = new Date(), tz: string = TZ) {
  const total = daysInMonth(key);
  const today = currentMonth(now, tz);
  const isCurrent = today.year === key.year && today.month === key.month;
  const isFuture = key.year * 12 + key.month > today.year * 12 + today.month;

  if (isFuture) return { elapsed: 0, total, isCurrent: false };
  if (!isCurrent) return { elapsed: total, total, isCurrent: false };

  return { elapsed: zonedParts(now, tz).day, total, isCurrent: true };
}

export function monthLabel({ year, month }: MonthKey): string {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function monthParam({ year, month }: MonthKey): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function parseMonthParam(value: string | undefined | null): MonthKey | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

/** Which month an instant falls in, in your timezone. */
export function monthKeyOf(iso: string, tz: string = TZ): MonthKey {
  const p = zonedParts(new Date(iso), tz);
  return { year: p.year, month: p.month };
}

export function sameMonth(a: MonthKey, b: MonthKey): boolean {
  return a.year === b.year && a.month === b.month;
}

/** Day-of-month (1-based) for an instant, in your timezone. */
export function dayOfMonth(iso: string, tz: string = TZ): number {
  return zonedParts(new Date(iso), tz).day;
}

export function formatDate(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: tz,
  });
}

export function formatDateTime(iso: string, tz: string = TZ): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: tz,
  });
}

/** Value for a datetime-local input, rendered in your timezone. */
export function toLocalInputValue(date: Date = new Date(), tz: string = TZ): string {
  const p = zonedParts(date, tz);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** Parse a datetime-local input value as a wall-clock time in your timezone. */
export function fromLocalInputValue(value: string, tz: string = TZ): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  return zonedTimeToUtc(+m[1], +m[2], +m[3], +m[4], +m[5], 0, tz);
}
