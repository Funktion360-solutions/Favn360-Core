import type { CalendarEvent } from "@/app/kalender/types";

export const meetingTemplates = [
  { title: "Før mødet", text: "Deltagere:\nFormål med mødet:\nMine spørgsmål:\nMine ønsker:\nDokumenter jeg vil medbringe:" },
  { title: "Under mødet", text: "Mine noter:\nHvad blev drøftet?\nHvad blev aftalt?" },
  { title: "Efter mødet", text: "Mit eget referat:\nMine næste skridt:\nHvem følger op?\nFrister og næste møde:" }
] as const;

export function appendMeetingTemplate(notes: string, template: string) {
  return notes.trim() ? notes.trimEnd() + "\n\n" + template : template;
}

export function groupMeetings(events: CalendarEvent[], now: number) {
  const sorted = events.filter((event) => event.event_type === "meeting").sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
  const upcoming = sorted.filter((event) => event.status === "planned" && Date.parse(event.end_time) >= now);
  const previous = sorted.filter((event) => !upcoming.includes(event)).reverse();
  return { upcoming, previous };
}

export function validMeetingNotes(value: unknown): value is string {
  return typeof value === "string" && value.length <= 16000;
}

export function meetingId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
