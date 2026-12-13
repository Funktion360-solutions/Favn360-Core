import Link from "next/link";
import { BriefcaseBusiness, CalendarDays, ChevronLeft, ChevronRight, BookOpen } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import type { DiaryEntry } from "@/types/database";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { copenhagenDateKey, copenhagenDateTimeToUtcIso, copenhagenTimeValue } from "@/app/kalender/time";
import type { CalendarEvent } from "@/app/kalender/types";
import { addPracticeDays, practiceWeekStart, validPracticeDate, practiceDuration, practiceDiary } from "@/lib/practice-overview";

type Employment = {
  in_practice: boolean | null;
  practice_company: string | null;
  practice_start_date: string | null;
  practice_end_date: string | null;
  practice_hours_per_week: number | null;
  practice_contact_person: string | null;
};

function dateLabel(key: string) {
  return new Date(key + "T12:00:00Z").toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Copenhagen" });
}

function eventMinutes(event: CalendarEvent) {
  if (event.all_day || copenhagenDateKey(event.start_time) !== copenhagenDateKey(event.end_time)) return null;
  const minutes = (Date.parse(event.end_time) - Date.parse(event.start_time)) / 60000;
  return Number.isInteger(minutes) && minutes > 0 ? minutes : null;
}

function plannedMinutes(events: CalendarEvent[]) {
  const relevant = events.filter((event) => event.status !== "cancelled");
  let total = 0;
  let previousEnd = -Infinity;
  for (const event of relevant) {
    const minutes = eventMinutes(event);
    const start = Date.parse(event.start_time);
    if (minutes === null || start < previousEnd) return null;
    total += minutes;
    previousEnd = Date.parse(event.end_time);
  }
  return relevant.length ? total : null;
}

function DiaryNotes({ entry }: { entry: DiaryEntry }) {
  const values = entry as unknown as Record<string, unknown>;
  const items = [
    ["Arbejdsopgaver", values.work_notes],
    ["Opgaver jeg måtte stoppe eller springe over", values.skipped_or_stopped_tasks],
    ["Begrænsninger", values.limited_tasks],
    ["Det, der gik godt", values.work_went_well ?? values.went_well_work],
    ["Det, der var svært", values.work_difficulties ?? values.difficult_work],
    ["Mine pauser", values.break_description],
    ["Fraværsårsag", values.absence_reason]
  ].filter((item) => typeof item[1] === "string" && item[1].trim() !== "");
  if (!items.length) return null;
  return <details className="mt-4 rounded-lg border border-funktion-line p-3"><summary className="focus-ring cursor-pointer font-medium text-funktion-blue">Mine noter fra dagen</summary><dl className="mt-3 grid gap-3 sm:grid-cols-2">{items.map(([label, text]) => <div key={String(label)}><dt className="text-sm font-semibold">{String(label)}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-black/75">{String(text)}</dd></div>)}</dl></details>;
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="rounded-2xl border border-funktion-line bg-white p-5 shadow-calm"><p className="text-sm font-medium text-black/65">{label}</p><p className="mt-2 text-2xl font-semibold text-funktion-blue">{value}</p><p className="mt-2 text-xs leading-5 text-black/65">{detail}</p></div>;
}

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const user = await requireUser("citizen");
  const today = copenhagenDateKey(new Date());
  const { week } = await searchParams;
  const first = practiceWeekStart(validPracticeDate(week) ? week : today);
  const next = addPracticeDays(first, 7);
  const last = addPracticeDays(first, 6);
  const currentWeek = practiceWeekStart(today);
  const { citizen, warning: citizenWarning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Dine oplysninger kan ikke hentes lige nu." };
  let events: CalendarEvent[] = [];
  let employment: Employment | null = null;
  let diaries: { data: DiaryEntry[]; warning: string | null } = { data: [], warning: null };
  let calendarWarning: string | null = null;
  let employmentWarning: string | null = null;
  if (citizen) {
    const supabase = await createClient();
    const [calendar, profile, diaryResult] = await Promise.all([
      supabase.from("calendar_events").select("id,citizen_id,title,description,location,event_type,status,visibility,start_time,end_time,all_day").eq("citizen_id", citizen.id).eq("event_type", "practice").gte("start_time", copenhagenDateTimeToUtcIso(first, "00:00")).lt("start_time", copenhagenDateTimeToUtcIso(next, "00:00")).order("start_time", { ascending: true }),
      supabase.from("citizen_employment").select("in_practice,practice_company,practice_start_date,practice_end_date,practice_hours_per_week,practice_contact_person").eq("citizen_id", citizen.id).maybeSingle(),
      supabase.from("diary_entries").select("*").eq("citizen_id", citizen.id).gte("entry_date", first).lt("entry_date", next).order("entry_date", { ascending: true })
    ]);
    if (calendar.error) calendarWarning = "Praktikaftalerne kunne ikke hentes.";
    else events = ((calendar.data ?? []) as CalendarEvent[]).filter((event) => event.citizen_id === citizen.id);
    if (profile.error) employmentWarning = "Dine praktikoplysninger kunne ikke hentes fra din introduktionsprofil.";
    else employment = profile.data as Employment | null;
    diaries = diaryResult.error ? { data: [], warning: "Dagbogsregistreringerne kunne ikke hentes." } : { data: (diaryResult.data ?? []) as DiaryEntry[], warning: null };
  }
  const entries = diaries.data.filter((entry) => entry.citizen_id === citizen?.id && entry.entry_date >= first && entry.entry_date < next);
  const days = Array.from({ length: 7 }, (_, index) => {
    const key = addPracticeDays(first, index);
    const entry = entries.find((item) => item.entry_date === key);
    const dayEvents = events.filter((event) => copenhagenDateKey(event.start_time) === key);
    return { key, entry, diary: entry ? practiceDiary(entry) : null, events: dayEvents, plan: plannedMinutes(dayEvents) };
  });
  const practiceEntries = days.flatMap((day) => day.diary?.practice ? [day.diary] : []);
  const measured = practiceEntries.filter((entry) => entry.minutes !== null);
  const actual = measured.reduce((sum, entry) => sum + (entry.minutes ?? 0), 0);
  const pauses = measured.filter((entry) => entry.breaks !== null);
  const pauseTotal = pauses.reduce((sum, entry) => sum + (entry.breaks ?? 0), 0);
  const activePlans = events.filter((event) => event.status !== "cancelled");
  const planComplete = activePlans.length > 0 && days.every((day) => !day.events.some((event) => event.status !== "cancelled") || day.plan !== null);
  const planTotal = planComplete ? days.reduce((sum, day) => sum + (day.plan ?? 0), 0) : null;
  const location = employment ? employment.practice_company : citizen?.practice_place;
  const start = employment ? employment.practice_start_date : citizen?.practice_start_date;
  const end = employment ? employment.practice_end_date : citizen?.practice_end_date;
  const hours = employment ? employment.practice_hours_per_week : citizen?.weekly_hours;
  const contact = employment ? employment.practice_contact_person : citizen?.contact_person;
  const status = employment?.in_practice === false ? "Ikke i praktik" : end && end < today ? "Periode afsluttet" : start && start > today ? "Kommende forløb" : employment?.in_practice === true || location ? "Registreret praktik" : "Ingen praktikoplysninger";

  return (
    <AppShell user={user}>
      <div className="mx-auto grid max-w-5xl gap-6">
        <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8">
          <BriefcaseBusiness className="mb-4 h-8 w-8" aria-hidden="true" />
          <p className="text-sm text-white/80">Mit personlige overblik</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Min praktik</h1>
          <p className="mt-3 max-w-xl leading-7 text-white/90">Følg dine aftaler og dit registrerede fremmøde. Dine egne dagbøger og kalenderaftaler danner grundlag for overblikket.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/dagbog" className="focus-ring rounded-xl bg-white px-4 py-3 font-semibold text-funktion-blue">Skriv i min dagbog</Link>
            <Link href="/kalender" className="focus-ring rounded-xl border border-white px-4 py-3 font-semibold text-white">Planlæg i kalender</Link>
          </div>
        </header>
        {[citizenWarning, calendarWarning, employmentWarning, diaries.warning].filter(Boolean).map((warning, index) => <p role="alert" key={index} className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{warning}</p>)}
        {citizen ? <>
          <section className="rounded-2xl border border-funktion-line bg-white p-5 sm:p-6">
            <p className="text-sm font-semibold text-funktion-blue">{status}</p>
            <h2 className="mt-2 text-xl font-semibold">{location || "Mit praktikforløb"}</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              <div><dt className="text-sm text-black/65">Periode</dt><dd className="mt-1 font-medium">{start ? dateLabel(start) + " " + start.slice(0, 4) : "Ikke angivet"} – {end ? dateLabel(end) + " " + end.slice(0, 4) : "Ingen slutdato angivet"}</dd></div>
              <div><dt className="text-sm text-black/65">Aftalt ugentligt timetal</dt><dd className="mt-1 font-medium">{hours == null ? "Ikke angivet" : Number(hours).toLocaleString("da-DK") + " timer"}</dd></div>
              <div><dt className="text-sm text-black/65">Kontaktperson</dt><dd className="mt-1 font-medium">{contact || "Ikke angivet"}</dd></div>
            </dl>
            <p className="mt-4 text-xs leading-5 text-black/60">Praktikprofilen er ikke en historisk oversigt over alle tidligere forløb. Planlæg og rediger enkelte aftaler i din kalender.</p>
          </section>
          <section aria-label="Vælg uge" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-funktion-line bg-white p-4">
            <Link aria-label="Forrige uge" href={`/praktik?week=${addPracticeDays(first, -7)}`} className="focus-ring rounded-lg border border-funktion-line p-3"><ChevronLeft className="h-5 w-5" /></Link>
            <div className="text-center"><h2 className="font-semibold text-funktion-blue">{dateLabel(first)} – {dateLabel(last)} {last.slice(0, 4)}</h2>{first !== currentWeek ? <Link href="/praktik" className="focus-ring text-sm underline text-funktion-blue">Tilbage til denne uge</Link> : <p className="text-sm text-black/65">Denne uge</p>}</div>
            <Link aria-label="Næste uge" href={`/praktik?week=${next}`} className="focus-ring rounded-lg border border-funktion-line p-3"><ChevronRight className="h-5 w-5" /></Link>
          </section>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Planlagt i kalender" value={practiceDuration(calendarWarning ? null : planTotal)} detail="Ikke-aflyste, tidsafgrænsede praktikaftaler med start i ugen." />
            <Metric label="Registreret fremmøde" value={practiceDuration(!diaries.warning && measured.length ? actual : null)} detail={`${measured.length} af ${practiceEntries.length} registrerede praktikdage med fremmødetid. Inkl. eventuelle pauser.`} />
            <Metric label="Registrerede pauser" value={practiceDuration(!diaries.warning && pauses.length ? pauseTotal : null)} detail={`Pausetid angivet på ${pauses.length} af ${measured.length} dage med fremmødetid.`} />
          </div>
          {!diaries.warning ? <div className="rounded-xl border border-funktion-line bg-white p-4 text-sm leading-6">
            <span className="font-semibold text-funktion-blue">{days.filter((day) => day.diary?.absence).length}</span> dage med registreret fravær · <span className="font-semibold text-funktion-blue">{days.filter((day) => day.diary?.draft).length}</span> kladder · <span className="font-semibold text-funktion-blue">{days.filter((day) => day.key <= today && !day.entry).length}</span> dage uden dagbog til og med i dag.
          </div> : null}
          <section className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold text-funktion-blue">Min uge</h2><Link href="/kalender" className="focus-ring inline-flex items-center gap-2 rounded-lg border border-funktion-line px-3 py-2 text-sm font-medium"><CalendarDays className="h-4 w-4" /> Åbn kalender</Link></div>
            {days.map((day) => <article key={day.key} className={`rounded-xl border bg-white p-4 sm:p-5 ${day.key === today ? "border-funktion-blue" : "border-funktion-line"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold capitalize text-funktion-blue">{dateLabel(day.key)}</h3>{day.key === today ? <span className="text-xs font-medium text-funktion-blue">I dag</span> : null}</div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div><p className="text-sm font-medium">Planlagte aftaler</p>{calendarWarning ? <p className="text-sm text-black/65">Ikke tilgængelige</p> : day.events.length ? <ul className="mt-2 grid gap-1 text-sm">{day.events.map((event) => <li key={event.id} className="rounded-lg bg-funktion-pale p-2">{event.title} · {event.all_day ? "Hele dagen" : copenhagenTimeValue(event.start_time) + "–" + copenhagenTimeValue(event.end_time)}{event.status === "cancelled" ? " · Aflyst" : event.status === "missed" ? " · Udeblevet" : event.status === "completed" ? " · Gennemført" : ""}</li>)}</ul> : <p className="mt-1 text-sm text-black/65">Ingen praktikaftaler registreret</p>}</div>
                <div><p className="text-sm font-medium">Min dagbog</p>{diaries.warning ? <p className="text-sm text-black/65">Ikke tilgængelig</p> : day.entry && day.diary ? <div className="mt-1 grid gap-2 text-sm"><p>{day.diary.absence ? "Fravær registreret" : day.diary.practice ? practiceDuration(day.diary.minutes) + " fremmøde" : "Ingen praktik angivet"}{day.diary.draft ? " · Kladde" : ""}</p><Link className="focus-ring inline-flex w-fit items-center gap-2 font-semibold text-funktion-blue underline" href={`/dagbog/${day.entry.id}`}><BookOpen className="h-4 w-4" /> Se dagbog</Link></div> : <p className="mt-1 text-sm text-black/65">{day.key > today ? "Fremtidig dag" : "Ingen dagbog registreret"}{day.key === today ? <Link href="/dagbog" className="ml-2 font-semibold text-funktion-blue underline">Skriv dagbog</Link> : null}</p>}</div>
              </div>
              {!diaries.warning && day.entry ? <DiaryNotes entry={day.entry} /> : null}
            </article>)}
          </section>
          <p className="rounded-xl bg-funktion-pale p-4 text-sm leading-6 text-black/75">Manglende registrering betyder ikke fravær. Kladder kan indgå i tallene og er markeret i ugeoversigten. Fremmøde og pauser dokumenterer ikke i sig selv arbejdsevne.</p>
        </> : <p className="rounded-xl border border-funktion-line p-5">Din profil er ikke tilgængelig endnu. Gå til <Link href="/dashboard/borger" className="font-semibold underline">dit overblik</Link>.</p>}
      </div>
    </AppShell>
  );
}
