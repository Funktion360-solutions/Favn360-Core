"use client";

import { startTransition, useActionState, useState } from "react";
import { addGoal, addContact, removePersonalItem, type PersonalState } from "@/app/personal-actions";
import { goalTypes, contactTypes } from "@/lib/personal-tools";

const initial: PersonalState = { ok: false, message: "" };
const field = "focus-ring w-full rounded-lg border border-funktion-line bg-white px-4 py-3";
function Feedback({ state }: { state: PersonalState }) {
  return state.message ? <p role={state.ok ? "status" : "alert"} className={`rounded-lg p-3 text-sm ${state.ok ? "bg-funktion-pale text-funktion-blue" : "bg-amber-50 text-amber-900"}`}>{state.message}</p> : null;
}

export function GoalForm() {
  const [type, setType] = useState("custom");
  const [state, action, pending] = useActionState(addGoal, initial);
  return <form action={action} onSubmit={(event) => { event.preventDefault(); if (!pending) { const data = new FormData(event.currentTarget); startTransition(() => action(data)); } }} className="grid gap-3">
    <label className="grid gap-2 text-sm font-medium">Hvad vil du arbejde hen imod?<select name="goal_type" value={type} onChange={(event) => setType(event.target.value)} className={field}><option value="custom">Mit eget mål</option>{goalTypes.map((goal) => <option key={goal} value={goal}>{goal}</option>)}</select></label>
    {type === "custom" ? <label className="grid gap-2 text-sm font-medium">Beskriv dit mål<textarea name="custom_goal" maxLength={300} required rows={3} className={field} placeholder="Skriv med dine egne ord" /></label> : null}
    <button disabled={pending} className="focus-ring w-fit rounded-xl bg-funktion-blue px-5 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Gemmer..." : "Tilføj mål"}</button><Feedback state={state} />
  </form>;
}

export function ContactForm() {
  const [state, action, pending] = useActionState(addContact, initial);
  return <form action={action} onSubmit={(event) => { event.preventDefault(); if (!pending) { const data = new FormData(event.currentTarget); startTransition(() => action(data)); } }} className="grid gap-3">
    <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Kontaktpersonens navn<input name="name" required maxLength={160} className={field} /></label><label className="grid gap-2 text-sm font-medium">Kontaktens rolle<select name="contact_type" defaultValue="Anden kontaktperson" className={field}>{contactTypes.map((type) => <option key={type}>{type}</option>)}</select></label></div>
    <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Telefon<input name="phone" type="tel" maxLength={60} className={field} /></label><label className="grid gap-2 text-sm font-medium">E-mail<input name="email" type="email" maxLength={254} className={field} /></label></div>
    <label className="grid gap-2 text-sm font-medium">Mine noter<textarea name="notes" maxLength={4000} rows={3} className={field} placeholder="Fx telefontider eller aftaler" /></label>
    <button disabled={pending} className="focus-ring w-fit rounded-xl bg-funktion-blue px-5 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Gemmer..." : "Tilføj kontakt"}</button><Feedback state={state} />
  </form>;
}

export function RemovePersonalItem({ id, type }: { id: string; type: "goal" | "contact" }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(removePersonalItem, initial);
  return <div className="grid gap-2">{!open ? <button type="button" onClick={() => setOpen(true)} className="focus-ring w-fit rounded-lg border border-funktion-line px-3 py-2 text-sm text-black/70">Fjern {type === "goal" ? "mål" : "kontakt"}</button> : <form action={action} className="grid gap-2 rounded-lg border border-funktion-line p-3"><input type="hidden" name="id" value={id} /><input type="hidden" name="type" value={type} /><input type="hidden" name="confirmed" value="yes" /><p className="text-sm">Dette sletter {type === "goal" ? "målet" : "kontakten"} permanent fra din liste. Vil du fortsætte?</p><div className="flex flex-wrap gap-2"><button disabled={pending} className="focus-ring rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800">{pending ? "Sletter..." : "Bekræft sletning"}</button><button type="button" disabled={pending} onClick={() => setOpen(false)} className="focus-ring rounded-lg border border-funktion-line px-3 py-2 text-sm">Annuller</button></div><Feedback state={state} /></form>}</div>;
}
