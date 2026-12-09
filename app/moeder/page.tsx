import Link from "next/link";
import { CalendarDays, UsersRound, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { eventStatuses, type CalendarEvent } from "@/app/kalender/types";
import { groupMeetings } from "@/lib/meeting-center";
import { MeetingCreate } from "./MeetingForms";

function MeetingList({ title, events }: { title: string; events: CalendarEvent[] }) {
  return <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">{title}</h2>{events.length ? events.map((event) => <Link key={event.id} href={`/moeder/${event.id}`} className="focus-ring flex items-center gap-4 rounded-xl border border-funktion-line bg-white p-4 hover:bg-funktion-pale"><CalendarDays className="h-6 w-6 shrink-0 text-funktion-blue" /><div className="min-w-0 flex-1"><h3 className="break-words font-semibold text-funktion-blue">{event.title}</h3><p className="mt-1 text-sm text-black/70">{new Date(event.start_time).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", dateStyle: "medium", ...(event.all_day ? {} : { timeStyle: "short" }) })} · {eventStatuses.find((status) => status.value === event.status)?.label ?? event.status}</p>{event.location ? <p className="mt-1 break-words text-sm text-black/65">{event.location}</p> : null}</div><ChevronRight className="h-5 w-5 shrink-0 text-funktion-blue" /></Link>) : <p className="rounded-xl border border-funktion-line p-4 text-sm text-black/70">Ingen møder i denne gruppe.</p>}</section>;
}

export default async function MeetingsPage() {
  const user = await requireUser("citizen");
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Databasen er ikke tilgængelig." };
  let events: CalendarEvent[] = [];
  let readWarning: string | null = null;
  if (citizen) {
    const supabase = await createClient();
    const result = await supabase.from("calendar_events").select("id,citizen_id,title,location,event_type,status,visibility,start_time,end_time,all_day").eq("citizen_id", citizen.id).eq("event_type", "meeting").order("start_time", { ascending: true });
    if (result.error) readWarning = "Dine møder kunne ikke hentes.";
    else events = ((result.data ?? []) as Omit<CalendarEvent, "description">[]).filter((event) => event.citizen_id === citizen.id).map((event) => ({ ...event, description: null }));
  }
  const { upcoming, previous } = groupMeetings(events, Date.now());
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><UsersRound className="mb-4 h-8 w-8" aria-hidden="true" /><p className="text-sm text-white/80">Mit personlige mødecenter</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Mine møder</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Forbered dine spørgsmål, saml dine noter og følg op på dine aftaler.</p><div className="mt-5 flex flex-wrap gap-3">{citizen ? <a href="#nyt" className="focus-ring rounded-xl bg-white px-4 py-3 font-semibold text-funktion-blue">Opret møde</a> : null}<Link href="/kalender" className="focus-ring rounded-xl border border-white px-4 py-3 font-semibold text-white">Min kalender</Link></div></header>
    {warning || readWarning ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning ?? readWarning}</p> : null}
    {citizen ? <>{!readWarning ? <><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-funktion-line p-5"><p className="text-sm text-black/65">Kommende eller igangværende møder</p><p className="mt-2 text-3xl font-semibold text-funktion-blue">{upcoming.length}</p></div><div className="rounded-2xl border border-funktion-line p-5"><p className="text-sm text-black/65">Tidligere eller afsluttede mødeaftaler</p><p className="mt-2 text-3xl font-semibold text-funktion-blue">{previous.length}</p></div></div><MeetingList title="Kommende møder" events={upcoming} /><MeetingList title="Tidligere og afsluttede møder" events={previous} /></> : null}<section id="nyt" className="grid gap-4 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Nyt møde</h2><p className="text-sm text-black/70">Oprettes direkte i din kalender. Ingen invitationer sendes automatisk.</p><MeetingCreate /></section></> : null}
  </div></AppShell>;
}
