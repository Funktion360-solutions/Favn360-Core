"use client";

import { startTransition, useActionState, useState } from "react";
import { createMeeting, saveMeetingNotes, type MeetingState } from "./actions";
import { appendMeetingTemplate, meetingTemplates } from "@/lib/meeting-center";

const initialState: MeetingState = { ok: false, message: "" };
const fieldClass = "focus-ring rounded-lg border border-funktion-line bg-white px-4 py-3";

export function MeetingCreate() {
  const [state, action, pending] = useActionState(createMeeting, initialState);
  return <form action={action} onSubmit={(event) => { event.preventDefault(); if (!pending) { const data = new FormData(event.currentTarget); startTransition(() => action(data)); } }} className="grid gap-3">
    <label className="grid gap-1 text-sm font-medium">Mødets titel<input name="title" required maxLength={160} className={fieldClass} placeholder="Fx opfølgningsmøde" /></label>
    <label className="grid gap-1 text-sm font-medium">Mødested eller mødeform<input name="location" maxLength={300} className={fieldClass} placeholder="Fx telefon, video eller adresse" /></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className="grid min-w-0 gap-1 text-sm font-medium">Start (dansk tid)<input type="datetime-local" name="start" required className={fieldClass} /></label><label className="grid min-w-0 gap-1 text-sm font-medium">Slut (dansk tid)<input type="datetime-local" name="end" required className={fieldClass} /></label></div>
    <button disabled={pending} className="focus-ring w-fit rounded-xl bg-funktion-blue px-5 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Opretter..." : "Opret møde"}</button>
    {state.message ? <p role={state.ok ? "status" : "alert"} className="text-sm">{state.message}</p> : null}
  </form>;
}

export function MeetingNotes({ id, description }: { id: string; description: string | null }) {
  const [notes, setNotes] = useState(description ?? "");
  const [state, action, pending] = useActionState(saveMeetingNotes, initialState);
  const [initialDescription] = useState(description);
  const previous = state.savedNotes !== undefined ? state.savedNotes || null : initialDescription;
  const original = previous ?? "";
  return <form action={action} onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }} className="grid gap-4">
    <input type="hidden" name="meeting_id" value={id} />
    <input type="hidden" name="previous" value={previous ?? ""} />
    <input type="hidden" name="previous_was_null" value={previous === null ? "yes" : "no"} />
    <div><h2 className="text-lg font-semibold text-funktion-blue">Mine mødenoter</h2><p className="mt-1 text-sm leading-6 text-black/70">Brug en skabelon eller skriv frit. Skabeloner tilføjes efter din eksisterende tekst. Noterne gemmes i mødeaftalens beskrivelse og vises derfor også i kalenderen.</p></div>
    <div className="flex flex-wrap gap-2">{meetingTemplates.map((template) => <button key={template.title} type="button" disabled={pending} onClick={() => setNotes((current) => appendMeetingTemplate(current, template.text).length <= 16000 ? appendMeetingTemplate(current, template.text) : current)} className="focus-ring rounded-lg border border-funktion-line bg-funktion-pale px-3 py-2 text-sm font-semibold text-funktion-blue">+ {template.title}</button>)}</div>
    <label className="grid gap-2 text-sm font-medium">Min dagsorden, referat og opfølgning<textarea name="notes" disabled={pending} maxLength={16000} rows={14} value={notes} onChange={(event) => setNotes(event.target.value)} className={fieldClass} /></label>
    <p className="text-xs text-black/65">{notes.length.toLocaleString("da-DK")} / 16.000 tegn · {notes !== original ? "Ændringer er ikke gemt" : "Ingen nye ændringer"}</p>
    <button disabled={pending} className="focus-ring w-fit rounded-xl bg-funktion-blue px-5 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Gemmer..." : "Gem mine noter"}</button>
    {state.message ? <p role={state.ok ? "status" : "alert"} className={`rounded-lg p-3 text-sm ${state.ok ? "bg-green-50 text-green-900" : "bg-amber-50 text-amber-900"}`}>{state.message}</p> : null}
  </form>;
}
