"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { copenhagenDateKey, copenhagenLocalInputToUtcIso, copenhagenTimeValue } from "@/app/kalender/time";
import { meetingId, validMeetingNotes } from "@/lib/meeting-center";
import { validPracticeDate } from "@/lib/practice-overview";

export type MeetingState = { ok: boolean; message: string; savedNotes?: string };

async function owner() {
  const user = await getCurrentUser();
  if (!user || user.role !== "citizen" || !hasSupabaseEnv()) return null;
  const { citizen } = await getCitizenByUserId(user.id);
  return citizen ? { user, citizen } : null;
}

function refreshMeeting(id: string) {
  revalidatePath("/moeder");
  revalidatePath(`/moeder/${id}`);
  revalidatePath("/kalender");
  revalidatePath("/dashboard/borger");
}

function localTime(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) || !validPracticeDate(value.slice(0, 10))) return null;
  try {
    const iso = copenhagenLocalInputToUtcIso(value);
    if (!iso || copenhagenDateKey(iso) + "T" + copenhagenTimeValue(iso) !== value) return null;
    return iso;
  } catch { return null; }
}

export async function createMeeting(_state: MeetingState, formData: FormData): Promise<MeetingState> {
  const session = await owner();
  if (!session) return { ok: false, message: "Din borgerprofil er ikke tilgængelig." };
  const title = String(formData.get("title") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const start = localTime(formData.get("start"));
  const end = localTime(formData.get("end"));
  if (!title || title.length > 160 || location.length > 300 || !start || !end || Date.parse(end) <= Date.parse(start)) return { ok: false, message: "Kontrollér titel, mødested, dato og tidspunkt. Sluttiden skal være efter starttiden." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("calendar_events").insert({
    citizen_id: session.citizen.id, created_by: session.user.id, title, location: location || null, start_time: start, end_time: end,
    event_type: "meeting", status: "planned", visibility: "private", all_day: false, description: null
  }).select("id").single();
  if (error || !data) return { ok: false, message: "Mødet kunne ikke oprettes. Kontrollér kalenderen, før du prøver igen." };
  refreshMeeting(data.id);
  return { ok: true, message: "Mødet er oprettet i din kalender." };
}

export async function saveMeetingNotes(_state: MeetingState, formData: FormData): Promise<MeetingState> {
  const session = await owner();
  const id = formData.get("meeting_id");
  const notes = formData.get("notes");
  const previous = formData.get("previous");
  const previousWasNull = formData.get("previous_was_null") === "yes";
  if (!session || !meetingId(id) || !validMeetingNotes(notes) || !validMeetingNotes(previous)) return { ..._state, ok: false, message: "Noterne kunne ikke gemmes. Kontrollér længden og din adgang." };
  const supabase = await createClient();
  let query = supabase.from("calendar_events").update({ description: notes || null }).eq("id", id).eq("citizen_id", session.citizen.id).eq("event_type", "meeting").eq("visibility", "private");
  query = previousWasNull ? query.is("description", null) : query.eq("description", previous);
  const { data, error } = await query.select("id").maybeSingle();
  if (error || !data) return { ..._state, ok: false, message: "Noterne kunne ikke gemmes. Mødet kan være ændret, slettet eller delt. Bevar din tekst, og kontrollér mødet igen." };
  refreshMeeting(id);
  return { ok: true, message: "Dine mødenoter er gemt.", savedNotes: notes };
}
