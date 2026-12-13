import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { eventStatuses, type CalendarEvent } from "@/app/kalender/types";
import { meetingId } from "@/lib/meeting-center";
import { MeetingNotes } from "../MeetingForms";
import { PdfExportModal } from "@/components/PdfExportModal";

export default async function MeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("citizen");
  const { id } = await params;
  if (!meetingId(id) || !hasSupabaseEnv()) notFound();
  const { citizen } = await getCitizenByUserId(user.id);
  if (!citizen) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("calendar_events").select("id,citizen_id,title,description,location,event_type,status,visibility,start_time,end_time,all_day").eq("id", id).eq("citizen_id", citizen.id).eq("event_type", "meeting").maybeSingle();
  if (error || !data || data.citizen_id !== citizen.id) notFound();
  const event = data as CalendarEvent;
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <Link href="/moeder" className="focus-ring w-fit font-semibold text-funktion-blue underline">Tilbage til mine møder</Link>
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><p className="text-sm text-white/80">{eventStatuses.find((status) => status.value === event.status)?.label ?? event.status}</p><h1 className="mt-2 break-words text-3xl font-semibold">{event.title}</h1><p className="mt-3 text-white/90">{new Date(event.start_time).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", dateStyle: "full", ...(event.all_day ? {} : { timeStyle: "short" }) })}{event.all_day ? " · Hele dagen" : " – " + new Date(event.end_time).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", dateStyle: "short", timeStyle: "short" })}</p>{event.location ? <p className="mt-2 break-words">{event.location}</p> : null}<Link href="/kalender" className="focus-ring mt-4 inline-flex rounded-lg bg-white px-4 py-3 font-semibold text-funktion-blue">Ret aftalen i kalenderen</Link></header>
    <section className="grid gap-4 rounded-2xl border border-funktion-line p-5">
      <p className="rounded-lg bg-funktion-pale p-3 text-sm leading-6">Dette er dine egne noter, ikke et officielt referat. Noterne opbevares i kalenderaftalen og følger kalenderens eksisterende adgangsrettigheder. De slettes sammen med aftalen. Tilføj ikke fortrolige detaljer, før du har afklaret, hvem der har adgang til kalenderen.</p>
      {event.visibility === "private" ? <MeetingNotes key={event.id} id={event.id} description={event.description} /> : <div><h2 className="font-semibold text-funktion-blue">Mødets beskrivelse</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm">{event.description ?? "Ingen beskrivelse."}</p><p className="mt-3 text-sm text-black/65">Redigering her er kun aktiveret for aftaler markeret private i kalenderen.</p></div>}
    </section>
    <section className="grid gap-3 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Dokumentation til mødet</h2><p className="text-sm leading-6 text-black/70">Find dine relevante dagbøger og dokumenter, eller opret en rapport. Intet sendes til mødedeltagerne automatisk. Dokumenterne tilknyttes ikke permanent til mødet endnu.</p><div className="grid gap-2 sm:grid-cols-2"><Link href="/dagbog" className="focus-ring rounded-xl border border-funktion-line p-4 font-semibold text-funktion-blue">Mine dagbøger</Link><Link href="/dokumenter" className="focus-ring rounded-xl border border-funktion-line p-4 font-semibold text-funktion-blue">Mine dokumenter</Link><Link href="/praktik" className="focus-ring rounded-xl border border-funktion-line p-4 font-semibold text-funktion-blue">Min praktik</Link><Link href="/hverdag" className="focus-ring rounded-xl border border-funktion-line p-4 font-semibold text-funktion-blue">Min hverdag</Link></div><PdfExportModal citizenId={citizen.id} citizenName={citizen.citizen_name} /></section>
    <section className="grid gap-3 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Følg op på mødet</h2><p className="text-sm text-black/70">Skriv aftaler og frister i dine mødenoter. Opret en særskilt opfølgningsaftale i kalenderen, hvis du vil have den i dit kalenderoverblik.</p><Link href="/kalender" className="focus-ring w-fit rounded-xl border border-funktion-line px-4 py-3 font-semibold text-funktion-blue">Åbn kalender</Link></section>
  </div></AppShell>;
}
