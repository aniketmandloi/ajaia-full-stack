const UNITS = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
] as const;

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const absolute = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

/** "5 minutes ago" within the last week, a date before that. */
export function formatRelativeTime(iso: string, now = Date.now()) {
  const seconds = (now - Date.parse(iso)) / 1000;
  if (seconds >= 7 * 86_400) return absolute.format(new Date(iso));
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit);
  }
  return "just now";
}
