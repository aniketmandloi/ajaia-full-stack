import { expect, it } from "vitest";
import { formatRelativeTime } from "./format-relative-time";

const now = Date.parse("2026-01-20T12:00:00Z");

it.each([
  ["2026-01-20T11:59:40Z", "just now"],
  ["2026-01-20T12:00:05Z", "just now"],
  ["2026-01-20T11:55:00Z", "5 minutes ago"],
  ["2026-01-20T09:00:00Z", "3 hours ago"],
  ["2026-01-19T11:00:00Z", "yesterday"],
  ["2026-01-05T12:00:00Z", "Jan 5, 2026"],
])("formats %s as %s", (iso, expected) => {
  expect(formatRelativeTime(iso, now)).toBe(expected);
});
