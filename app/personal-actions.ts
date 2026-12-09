"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { hasSupabaseEnv } from "@/lib/env";
import { getCitizenByUserId } from "@/lib/citizens";
import { createClient } from "@/lib/supabase/server";
import { goalPayload, contactPayload } from "@/lib/personal-tools";
import { meetingId } from "@/lib/meeting-center";

export type PersonalState = { ok: boolean; message: string };
async function owner() {
  const user = await getCurrentUser();
  if (!user || user.role !== "citizen" || !hasSupabaseEnv()) return null;
  const { citizen } = await getCitizenByUserId(user.id);
  if (!citizen) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("citizen_onboarding").select("onboarding_completed").eq("citizen_id", citizen.id).maybeSingle();
  return !error && data?.onboarding_completed === true ? citizen : null;
}

export async function addGoal(_state: PersonalState, form: FormData): Promise<PersonalState> {
  const citizen = await owner();
  const payload = goalPayload(form.get("goal_type"), form.get("custom_goal") ?? "");
  if (!citizen) return { ok: false, message: "Afslut først introduktionen til Favn360, eller kontrollér din profil." };
  if (!payload) return { ok: false, message: "Vælg et mål eller skriv et gyldigt eget mål." };
  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase.from("citizen_goals").select("goal_type,custom_goal,active").eq("citizen_id", citizen.id);
  if (readError) return { ok: false, message: "Eksisterende mål kunne ikke kontrolleres." };
  if (existing?.some((goal) => goal.active && goal.goal_type === payload.goal_type && goal.custom_goal === payload.custom_goal)) return { ok: false, message: "Du har allerede dette aktive mål." };
  const { error } = await supabase.from("citizen_goals").insert({ ...payload, citizen_id: citizen.id });
  if (error) return { ok: false, message: "Målet kunne ikke gemmes." };
  revalidatePath("/maal");
  revalidatePath("/udvikling");
  return { ok: true, message: "Dit mål er tilføjet." };
}

export async function addContact(_state: PersonalState, form: FormData): Promise<PersonalState> {
  const citizen = await owner();
  const payload = contactPayload(Object.fromEntries(form.entries()));
  if (!citizen) return { ok: false, message: "Afslut først introduktionen til Favn360, eller kontrollér din profil." };
  if (!payload) return { ok: false, message: "Kontrollér navn, kategori, e-mail og feltlængder." };
  const supabase = await createClient();
  const { error } = await supabase.from("citizen_contacts").insert({ ...payload, citizen_id: citizen.id });
  if (error) return { ok: false, message: "Kontakten kunne ikke gemmes." };
  revalidatePath("/kontakter");
  return { ok: true, message: "Din kontakt er tilføjet." };
}

export async function removePersonalItem(_state: PersonalState, form: FormData): Promise<PersonalState> {
  const citizen = await owner();
  const id = form.get("id"), type = form.get("type");
  if (!citizen || !meetingId(id) || (type !== "goal" && type !== "contact") || form.get("confirmed") !== "yes") return { ok: false, message: "Sletningen blev ikke gennemført." };
  const supabase = await createClient();
  const table = type === "goal" ? "citizen_goals" : "citizen_contacts";
  const { data, error } = await supabase.from(table).delete().eq("id", id).eq("citizen_id", citizen.id).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "Elementet kunne ikke slettes eller findes ikke længere." };
  revalidatePath("/maal");
  revalidatePath("/kontakter");
  revalidatePath("/udvikling");
  return { ok: true, message: "Elementet er slettet." };
}
