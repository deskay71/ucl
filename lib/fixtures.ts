/**
 * Small display helpers shared by the fixture cards and the knockout pages.
 */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Format a YYYY-MM-DD date without touching the runtime timezone.
 *
 * `toLocaleDateString` on a UTC timestamp renders in the server's local zone,
 * which shifted every matchday by a day on UTC builds.
 */
export function formatUtcDate(iso: string, withYear = false): string {
  const [y, m, d] = iso.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const base = `${WEEKDAYS[day]} ${d} ${MONTHS[m - 1]}`;
  return withYear ? `${base} ${y}` : base;
}
