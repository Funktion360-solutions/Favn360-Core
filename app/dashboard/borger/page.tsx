import Link from "next/link";
import { BookOpen, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, ChevronRight, ContactRound, FolderOpen, HeartPulse, PenLine, ShieldCheck, Target, UsersRound } from "lucide-react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Section } from "@/components/Section";
import { StatusBadge } from "@/components/StatusBadge";
import { PdfExportModal } from "@/components/PdfExportModal";
import { PdfVersionHistory } from "@/components/PdfVersionHistory";
import { AiAnalysisPanel } from "@/components/AiAnalysisPanel";
import { requireUser } from "@/lib/auth";
import { fallbackSummary } from "@/lib/ai";
import { fetchCitizenDiaryEntries } from "@/lib/diary-data";
import { fetchPdfExportsForCitizen } from "@/lib/pdf-export-data";
import { fetchAnalysesForCitizen } from "@/lib/ai-analysis-data";
import type { DiaryEntry } from "@/types/database";
import { getCitizenByUserId } from "@/lib/citizens";
import { buildTrendData } from "@/lib/trend-data";
import { TrendCharts } from "@/components/TrendCharts";
import { createClient } from "@/lib/supabase/server";
import { copenhagenDateKey, copenhagenDateTimeToUtcIso, copenhagenTimeZone } from "@/app/kalender/time";
import { eventStatuses, eventTypes, type CalendarEvent, type CalendarEventStatus, type CalendarEventType } from "@/app/kalender/types";

async function shouldRedirectToCitizenOnboarding(citizenId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("citizen_onboarding")
    .select("onboarding_completed")
    .eq("citizen_id", citizenId)
    .maybeSingle();

  if (error) {
    console.error("[favn360] Borger-onboarding gate kunne ikke hentes.", error);
    return false;
  }

  return !data?.onboarding_completed;
}

function addDaysToDateKey(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
}

function eventTypeLabel(type: CalendarEventType) {
  return eventTypes.find((item) => item.value === type)?.label ?? type;
}

function eventStatusLabel(status: CalendarEventStatus) {
  return eventStatuses.find((item) => item.value === status)?.label ?? status;
}

function formatEventDateTime(event: CalendarEvent) {
  const start = new Date(event.start_time);

  if (event.all_day) {
    return start.toLocaleDateString("da-DK", {
      timeZone: copenhagenTimeZone,
      weekday: "long",
      day: "numeric",
      month: "long"
    });
  }

  return start.toLocaleString("da-DK", {
    timeZone: copenhagenTimeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

async function fetchDashboardCalendarEvents(citizenId: string | null) {
  if (!citizenId) {
    return {
      data: [] as CalendarEvent[],
      warning: null
    };
  }

  const supabase = await createClient();
  const todayKey = copenhagenDateKey(new Date());
  const rangeEndKey = addDaysToDateKey(todayKey, 8);
  const { data, error } = await supabase
    .from("calendar_events")
    .select("id,citizen_id,title,description,location,event_type,status,visibility,start_time,end_time,all_day")
    .eq("citizen_id", citizenId)
    .gte("start_time", copenhagenDateTimeToUtcIso(todayKey, "00:00"))
    .lt("start_time", copenhagenDateTimeToUtcIso(rangeEndKey, "00:00"))
    .order("start_time", { ascending: true });

  if (error) {
    console.error("[favn360] Dashboard-kalender kunne ikke hentes.", error);
    return {
      data: [] as CalendarEvent[],
      warning: "Kalenderaftaler kunne ikke hentes."
    };
  }

  return {
    data: ((data ?? []) as CalendarEvent[]).filter((event) => event.citizen_id === citizenId),
    warning: null
  };
}

export default async function CitizenDashboardPage() {
  const user = await requireUser("citizen");
  const { citizen, warning: citizenWarning } = await getCitizenByUserId(user.id);

  if (citizen && (await shouldRedirectToCitizenOnboarding(citizen.id))) {
    redirect("/onboarding/borger");
  }

  const { data: diaryEntries, warning } = await fetchCitizenDiaryEntries();
  const summary = fallbackSummary(diaryEntries, []);
  const trendData = buildTrendData(diaryEntries);
  const latestEntry = diaryEntries[0] ?? null;
  const citizenName = citizen?.citizen_name ?? user.fullName;
  const { data: pdfExports, warning: pdfWarning } = await fetchPdfExportsForCitizen(citizen?.id ?? null);
  const { data: analyses, warning: analysisWarning } = await fetchAnalysesForCitizen(citizen?.id ?? null);
  const { data: calendarEvents, warning: calendarWarning } = await fetchDashboardCalendarEvents(citizen?.id ?? null);

  return (
    <AppShell user={user}>
      <div className="grid gap-6">
        <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8">
          <p className="text-sm text-white/80">{new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long", timeZone: copenhagenTimeZone })}</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Velkommen, {citizenName}</h1>
          <p className="mt-3 max-w-xl leading-7 text-white/90">Favn360 er dit eget sted til at skrive om din hverdag og praktik, samle dokumentation og holde styr på dine aftaler.</p>
          <Link href="/dagbog" className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-funktion-blue">
            <PenLine className="h-5 w-5" aria-hidden="true" /> Min dagbog <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>
        <section aria-label="Dine værktøjer" className="grid gap-3 sm:grid-cols-2">
          {[
            { href: "/dagbog", title: "Min dagbog", text: "Skriv, fortsæt og find tidligere dage", icon: BookOpen },
            { href: "/hverdag", title: "Min hverdag", text: "Søvn, træthed, smerter og egne oplevelser", icon: HeartPulse },
            { href: "/praktik", title: "Min praktik", text: "Fremmøde, arbejdstid og ugeoverblik", icon: BriefcaseBusiness },
            { href: "/udvikling", title: "Min udvikling", text: "Sammenlign perioder og se dine mål", icon: ChartNoAxesCombined },
            { href: "/maal", title: "Mine mål", text: "Dine egne ønsker og målsætninger", icon: Target },
            { href: "/kontakter", title: "Mine kontakter", text: "Kontaktpersoner og praktiske oplysninger", icon: ContactRound },
            { href: "/dokumenter", title: "Mine dokumenter", text: "Dokumentbibliotek og egne rapporter", icon: FolderOpen },
            { href: "/moeder", title: "Mine møder", text: "Forberedelse, egne noter og opfølgning", icon: UsersRound },
            { href: "/kalender", title: "Min kalender", text: "Praktik og personlige aftaler", icon: CalendarDays },
            { href: "/rettigheder", title: "Mine rettigheder", text: "Registrerede valg, privatliv og kontakt", icon: ShieldCheck },
            { href: "/min-partsrepraesentant", title: "Min partsrepræsentant", text: "Samarbejde, tilknytning og anmodninger", icon: UsersRound }
          ].map(({ href, title, text, icon: Icon }) => (
            <Link key={href} href={href} className="focus-ring grid gap-2 rounded-xl border border-funktion-line bg-white p-5 shadow-calm hover:bg-funktion-pale">
              <Icon className="h-6 w-6 text-funktion-blue" aria-hidden="true" />
              <span className="font-semibold text-funktion-blue">{title}</span>
              <span className="text-sm leading-6 text-black/70">{text}</span>
            </Link>
          ))}
        </section>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-funktion-line bg-white p-4">
          <div><h2 className="font-semibold text-funktion-blue">Min dokumentation</h2><p className="text-sm text-black/70">Lav en rapport, når du har brug for den.</p></div>
          <PdfExportModal citizenId={citizen?.id} citizenName={citizenName} disabled={!citizen} />
        </div>

        {warning ? (
          <div className="rounded border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900">
            {warning}
          </div>
        ) : null}

        {citizenWarning && !warning ? (
          <div className="rounded border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900">
            {citizenWarning}
          </div>
        ) : null}

        {pdfWarning ? (
          <div className="rounded border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900">
            {pdfWarning}
          </div>
        ) : null}

        {analysisWarning ? (
          <div className="rounded border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900">
            {analysisWarning}
          </div>
        ) : null}

        {calendarWarning ? (
          <div className="rounded border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900">
            {calendarWarning}
          </div>
        ) : null}

        <Section title="Seneste dagbog">
          {latestEntry ? <DiaryEntryCard entry={latestEntry} /> : <p className="rounded-lg bg-funktion-pale p-4 text-sm leading-6">Du har endnu ikke gemt en dagbog. Start, når du har lyst.</p>}
        </Section>

        <Section title="Tidligere dagbøger">
          {diaryEntries.length > 0 ? (
            <div className="grid gap-4">
              {diaryEntries.slice(0, 5).map((entry) => (
                <DiaryEntryCard key={entry.id} entry={entry} />
              ))}
              <Link href="/dagbog#historik" className="focus-ring rounded-lg border border-funktion-line p-3 text-center font-semibold text-funktion-blue">Se alle mine dagbøger</Link>
            </div>
          ) : (
            <p className="rounded border border-funktion-line p-4 text-sm leading-6 text-black/70">
              Når du gemmer en dagbog, vises den her efter opdatering af siden.
            </p>
          )}
        </Section>

        <Section title="Favn360 Analyse">
          <AiAnalysisPanel
            citizenId={citizen?.id}
            analyses={analyses}
            mode="citizen"
            defaultPeriodStart={diaryEntries.at(-30)?.entry_date ?? diaryEntries.at(-1)?.entry_date ?? null}
            defaultPeriodEnd={diaryEntries[0]?.entry_date ?? null}
          />
        </Section>

        <Section title="Dokumentationsopsummering" description="Foreløbig lokal opsummering, hvis Favn360 Analyse ikke er genereret endnu.">
          <div className="grid gap-4 md:grid-cols-2">
            <SummaryBlock title="Objektive observationer" items={summary.objectiveObservations} />
            <SummaryBlock title="Borgerens egne beskrivelser" items={summary.citizenDescriptions} />
            <SummaryBlock title="Mønstre over tid" items={summary.patternsOverTime} />
            <SummaryBlock title="Skånebehov" items={summary.supportNeeds} />
          </div>
        </Section>

        <Section title="PDF-versioner">
          <PdfVersionHistory exports={pdfExports} />
        </Section>

        <Section
          title="Udvikling og trends"
          description="Visualisering af registreret udvikling over tid."
          >
            <TrendCharts data={trendData} />
            </Section>
        <Section title="Kalender" description="Dine nærmeste aftaler fra kalenderen.">
          <DashboardCalendar events={calendarEvents} />
        </Section>
      </div>
    </AppShell>
  );
}

function DashboardCalendar({ events }: { events: CalendarEvent[] }) {
  const todayKey = copenhagenDateKey(new Date());
  const now = Date.now();
  const todayEvents = events.filter((event) => copenhagenDateKey(event.start_time) === todayKey);
  const upcomingEvents = events.filter((event) => new Date(event.start_time).getTime() >= now);
  const nextEvent = upcomingEvents[0] ?? null;

  return (
    <div className="grid gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-funktion-blue">Overblik</h3>
          <p className="mt-1 text-sm text-black/65">Dagens aftaler, næste aftale og de kommende 7 dage.</p>
        </div>

        <Link
          href="/kalender"
          className="focus-ring inline-flex w-fit rounded border border-funktion-line px-4 py-2 text-sm font-semibold text-funktion-blue hover:bg-funktion-pale"
        >
          Åbn kalender
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-3 rounded border border-funktion-line p-4">
          <h3 className="font-semibold text-funktion-blue">Dagens aftaler</h3>
          {todayEvents.length > 0 ? (
            <div className="grid gap-3">
              {todayEvents.map((event) => (
                <DashboardCalendarEvent key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <p className="rounded border border-dashed border-funktion-line p-4 text-sm leading-6 text-black/70">
              Ingen aftaler i dag
            </p>
          )}
        </div>

        <div className="grid gap-3 rounded border border-funktion-line p-4">
          <h3 className="font-semibold text-funktion-blue">Næste aftale</h3>
          {nextEvent ? (
            <DashboardCalendarEvent event={nextEvent} />
          ) : (
            <p className="rounded border border-dashed border-funktion-line p-4 text-sm leading-6 text-black/70">
              Ingen kommende aftaler
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-3 rounded border border-funktion-line p-4">
        <h3 className="font-semibold text-funktion-blue">Kommende 7 dage</h3>
        {upcomingEvents.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {upcomingEvents.map((event) => (
              <DashboardCalendarEvent key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <p className="rounded border border-dashed border-funktion-line p-4 text-sm leading-6 text-black/70">
            Ingen kommende aftaler
          </p>
        )}
      </div>
    </div>
  );
}

function DashboardCalendarEvent({ event }: { event: CalendarEvent }) {
  const isPractice = event.event_type === "practice";

  return (
    <article className="rounded border border-funktion-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded px-3 py-1 text-xs font-semibold ${isPractice ? "bg-blue-50 text-blue-800" : "bg-funktion-pale text-funktion-blue"}`}>
          {eventTypeLabel(event.event_type)}
        </span>
        <span className="rounded border border-funktion-line px-3 py-1 text-xs font-semibold text-black/65">
          {eventStatusLabel(event.status)}
        </span>
      </div>

      <h4 className="mt-3 font-semibold text-funktion-blue">{event.title}</h4>
      <p className="mt-1 text-sm leading-6 text-black/70">{formatEventDateTime(event)}</p>
      {event.location ? <p className="mt-1 text-sm leading-6 text-black/70">Sted: {event.location}</p> : null}
    </article>
  );
}

function DiaryEntryCard({ entry }: { entry: DiaryEntry }) {
  const dbEntry = entry as DiaryEntry & Record<string, any>;

  const text =
    dbEntry.home_day_description ||
    dbEntry.home_day ||
    dbEntry.work_notes ||
    dbEntry.what_went_well ||
    "Ingen tekst registreret.";

  const hadPracticeDay = dbEntry.had_practice_day ?? dbEntry.was_practice_day;
  const workMinutes = dbEntry.calculated_work_minutes ?? dbEntry.total_work_minutes;

  return (
    <Link href={`/dagbog/${entry.id}`} className="focus-ring grid gap-3 rounded border border-funktion-line p-4 hover:bg-funktion-pale">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {new Date(`${entry.entry_date}T00:00:00`).toLocaleDateString("da-DK")}
        </h2>

        <StatusBadge status={entry.status ?? "draft"} />
      </div>

      <p className="leading-7 text-black/75">{text}</p>

      <p className="text-sm text-black/65">
        Praktik: {hadPracticeDay ? "ja" : "nej"} · Arbejdstid:{" "}
        {workMinutes !== null && workMinutes !== undefined
          ? `${workMinutes} minutter`
          : "ikke registreret"}
      </p>
    </Link>
  );
}

function SummaryBlock({
  title,
  items
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded border border-funktion-line p-4">
      <h3 className="font-semibold text-funktion-blue">{title}</h3>

      <ul className="mt-3 grid gap-2 text-sm leading-6 text-black/75">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
