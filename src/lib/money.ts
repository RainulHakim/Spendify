/**
 * All money in this app is integer cents. Nothing here ever returns a float
 * that later gets summed — rounding happens once, at parse time.
 */

/** Parse loose user input ("$12.50", "12", "1,234.5") into integer cents. */
export function parseAmountToCents(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;

  const cleaned = String(input)
    .replace(/[$,\s]/g, "")
    .trim();
  if (!cleaned) return null;
  if (!/^-?\d*\.?\d*$/.test(cleaned)) return null;

  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;

  const cents = Math.round(Math.abs(value) * 100);
  return cents > 0 ? cents : null;
}

export function formatCents(cents: number, opts: { cents?: boolean } = {}): string {
  const showCents = opts.cents ?? true;
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  });
}

/** Compact form for chart axes: $1.2k, $840 */
export function formatCentsShort(cents: number): string {
  const dollars = cents / 100;
  if (Math.abs(dollars) >= 1000) {
    return `$${(dollars / 1000).toFixed(dollars % 1000 === 0 ? 0 : 1)}k`;
  }
  return `$${Math.round(dollars)}`;
}
