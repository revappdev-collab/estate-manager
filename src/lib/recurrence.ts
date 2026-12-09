import { dayKey } from "@/lib/format";
import type { Recurrence } from "@/mock/types";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export const REMINDERS = ["None", "At the due time", "1 hour before", "1 day before", "1 week before"] as const;

/** Form-friendly draft of a recurrence, kept as strings so inputs stay controlled. */
export type RecurrenceDraft = {
  repeat: "none" | "daily" | "weekly" | "monthly" | "custom";
  every: string;
  unit: "days" | "weeks" | "months";
  weekdays: string[];
  ends: "never" | "after" | "on";
  afterCount: string;
  endDate: string;
};

export function emptyDraft(): RecurrenceDraft {
  return { repeat: "none", every: "2", unit: "weeks", weekdays: [], ends: "never", afterCount: "4", endDate: "" };
}

export function fromRecurrence(r?: Recurrence): RecurrenceDraft {
  if (!r) return emptyDraft();
  return {
    repeat: r.repeat,
    every: String(r.every),
    unit: r.unit,
    weekdays: r.weekdays,
    ends: r.ends,
    afterCount: String(r.afterCount ?? 4),
    endDate: r.endDate ?? "",
  };
}

export function toRecurrence(d: RecurrenceDraft): Recurrence | undefined {
  if (d.repeat === "none") return undefined;
  const every = d.repeat === "custom" ? Math.max(1, Number(d.every) || 1) : 1;
  const unit = d.repeat === "daily" ? "days" : d.repeat === "weekly" ? "weeks" : d.repeat === "monthly" ? "months" : d.unit;
  const weekdays = unit === "weeks" ? WEEKDAYS.filter((day) => d.weekdays.includes(day)) : [];
  return {
    repeat: d.repeat,
    every,
    unit,
    weekdays,
    ends: d.ends,
    afterCount: d.ends === "after" ? Math.max(1, Number(d.afterCount) || 1) : undefined,
    endDate: d.ends === "on" && d.endDate ? d.endDate : undefined,
  };
}

export function describeSchedule(r?: Recurrence): string | undefined {
  if (!r) return undefined;
  const days = r.weekdays.length ? ` on ${r.weekdays.join(", ")}` : "";
  let text = "Repeats every day";
  if (r.repeat === "weekly") text = `Repeats every week${days}`;
  if (r.repeat === "monthly") text = "Repeats every month";
  if (r.repeat === "custom") {
    const name = r.every === 1 ? r.unit.replace(/s$/, "") : r.unit;
    text = `Repeats every ${r.every} ${name}${r.unit === "weeks" ? days : ""}`;
  }
  if (r.ends === "after" && r.afterCount) text += ` for ${r.afterCount} occurrences`;
  if (r.ends === "on" && r.endDate) text += ` until ${r.endDate}`;
  return text;
}

function shiftDays(iso: string, days: number) {
  return new Date(Date.parse(iso) + days * 86_400_000).toISOString();
}

function shiftMonths(iso: string, months: number) {
  const d = new Date(iso);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1, d.getUTCHours(), d.getUTCMinutes()));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return target.toISOString();
}

function weekdayOf(iso: string) {
  return new Date(`${dayKey(iso)}T00:00:00Z`).getUTCDay();
}

function weekIndexOf(iso: string) {
  const dayNumber = Math.floor(Date.parse(`${dayKey(iso)}T00:00:00Z`) / 86_400_000);
  return Math.floor((dayNumber + 3) / 7);
}

/**
 * The next date after `iso` that the schedule lands on, or undefined when the series has ended.
 * `occurrencesDone` counts occurrences that already happened, including the one at `iso`.
 */
export function nextOccurrence(iso: string, r: Recurrence, occurrencesDone = 1): string | undefined {
  if (r.ends === "after" && r.afterCount && occurrencesDone >= r.afterCount) return undefined;
  let next: string;
  if (r.unit === "days") {
    next = shiftDays(iso, r.every);
  } else if (r.unit === "months") {
    next = shiftMonths(iso, r.every);
  } else if (r.weekdays.length === 0) {
    next = shiftDays(iso, 7 * r.every);
  } else {
    const wanted = r.weekdays.map((d) => WEEKDAY_INDEX[d]);
    const baseWeek = weekIndexOf(iso);
    next = shiftDays(iso, 7 * r.every);
    for (let d = 1; d <= 7 * r.every + 7; d++) {
      const candidate = shiftDays(iso, d);
      if (wanted.includes(weekdayOf(candidate)) && (weekIndexOf(candidate) - baseWeek) % r.every === 0) {
        next = candidate;
        break;
      }
    }
  }
  if (r.ends === "on" && r.endDate && dayKey(next) > r.endDate) return undefined;
  return next;
}

/** Future occurrences of a series whose day falls within [fromKey, toKey]. The first date itself is not included. */
export function projectOccurrences(iso: string, r: Recurrence, fromKey: string, toKey: string, limit = 12): string[] {
  const out: string[] = [];
  let cursor: string | undefined = iso;
  let done = 1;
  for (let i = 0; i < 400 && out.length < limit; i++) {
    cursor = nextOccurrence(cursor, r, done);
    if (!cursor) break;
    done += 1;
    const key = dayKey(cursor);
    if (key > toKey) break;
    if (key >= fromKey) out.push(cursor);
  }
  return out;
}

export function reminderOffsetMs(label?: string): number | undefined {
  switch (label) {
    case "At the due time":
      return 0;
    case "1 hour before":
      return 3_600_000;
    case "1 day before":
      return 86_400_000;
    case "1 week before":
      return 7 * 86_400_000;
    default:
      return undefined;
  }
}
