/** Week helpers in shop time (America/New_York). Weeks run Monday–Sunday. */
const TZ = "America/New_York";

function tzOffsetMs(d: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(d);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return asUtc - d.getTime();
}

/** Monday 00:00 shop time of the week containing `d`, as a real instant. */
export function weekStartET(d: Date = new Date()): Date {
  const local = new Date(d.getTime() + tzOffsetMs(d)); // wall-clock in UTC fields
  const dow = (local.getUTCDay() + 6) % 7; // Mon=0
  const mondayWall = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - dow);
  const guess = new Date(mondayWall);
  return new Date(mondayWall - tzOffsetMs(guess));
}

export function addWeeks(d: Date, n: number): Date {
  // Recompute from wall clock so DST changes don't drift the boundary.
  return weekStartET(new Date(d.getTime() + n * 7 * 864e5 + 12 * 36e5));
}

/** Stable key for a week: its Monday as YYYY-MM-DD (shop time). */
export function weekKey(weekStart: Date): string {
  return new Date(weekStart.getTime() + tzOffsetMs(weekStart)).toISOString().slice(0, 10);
}

export function weekFromKey(key: string): Date {
  return weekStartET(new Date(`${key}T12:00:00Z`));
}
