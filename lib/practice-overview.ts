import type { DiaryEntry } from "@/types/database";

export function addPracticeDays(key: string, days: number) {
  const date = new Date(key + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function practiceWeekStart(key: string) {
  const weekday = new Date(key + "T12:00:00Z").getUTCDay();
  return addPracticeDays(key, -((weekday + 6) % 7));
}

export function validPracticeDate(key: unknown): key is string {
  if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key) || key < "1900-01-01" || key > "2099-12-31") return false;
  const date = new Date(key + "T12:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === key;
}

export function practiceDuration(minutes: number | null) {
  if (minutes === null) return "Ikke registreret";
  return `${Math.floor(minutes / 60)} t. ${minutes % 60} min.`;
}

function numericMinutes(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "number" && typeof value !== "string") return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 1440 ? number : null;
}

export function practiceDiary(entry: DiaryEntry) {
  const fields = entry as unknown as Record<string, unknown>;
  const practice = fields.had_practice_day === true || fields.was_practice_day === true;
  const absence = fields.absence === true;
  const minutes = numericMinutes(fields.calculated_work_minutes ?? fields.total_work_minutes);
  const breaks = numericMinutes(fields.break_total_minutes ?? fields.break_length);
  return {
    practice,
    absence,
    minutes: practice && !absence ? minutes : null,
    breaks: practice && !absence && minutes !== null && breaks !== null && breaks <= minutes ? breaks : null,
    draft: entry.status === "draft"
  };
}
