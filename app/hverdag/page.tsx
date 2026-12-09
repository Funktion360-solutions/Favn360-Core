import Link from "next/link";
import { BookOpen, HeartPulse, Moon, House } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { copenhagenDateKey } from "@/app/kalender/time";
import { addPracticeDays } from "@/lib/practice-overview";
import { dailyTimes, everydayDiary, everydaySummary, meanScale, type EverydayDiary } from "@/lib/everyday-overview";
import type { DiaryEntry } from "@/types/database";

function dateLabel(date: string) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Copenhagen" });
}

function scaleLabel(value: number | null) {
  return value === null ? "Ikke registreret" : value.toLocaleString("da-DK", { maximumFractionDigits: 1 }) + " / 10";
}

function Scale({ value, label }: { value: number | null; label: string }) {
  return <div className="grid gap-1"><div className="flex flex-wrap items-baseline justify-between gap-1 text-sm"><span>{label}</span><span className="font-semibold text-funktion-blue">{scaleLabel(value)}</span></div><div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-funktion-pale">{value !== null ? <div className="h-full rounded-full bg-funktion-blue" style={{ width: `${value * 10}%` }} /> : null}</div></div>;
}

function SummaryCard({ label, value, count }: { label: string; value: number | null; count: number }) {
  return <div className="grid gap-3 rounded-2xl border border-funktion-line bg-white p-5 shadow-calm"><p className="text-sm font-medium text-black/65">{label}</p><p className="text-2xl font-semibold text-funktion-blue">{scaleLabel(value)}</p><p className="text-xs text-black/65">{count} dage med registreret værdi</p></div>;
}

function EverydayTrend({ label, days, read, first, period }: { label: string; days: EverydayDiary[]; read: (day: EverydayDiary) => number | null; first: string; period: number }) {
  const values = new Map(days.map((day) => [day.date, read(day)]));
  const points = Array.from({ length: period }, (_, i) => ({ date: addPracticeDays(first, i), x: 30 + i * 570 / (period - 1), value: values.get(addPracticeDays(first, i)) ?? null }));
  const y = (value: number) => 126 - value * 11;
  const hasValues = points.some((point) => point.value !== null);
  return <div className="grid gap-3 rounded-xl border border-funktion-line p-3 sm:p-4">
    <h3 className="font-semibold text-funktion-blue">{label}</h3>
    {hasValues ? <svg viewBox="0 0 620 156" className="w-full" role="img" aria-label={label + " over tid. De præcise værdier findes nedenfor."}>
      {[0, 5, 10].map((tick) => <g key={tick}><line x1="30" x2="600" y1={y(tick)} y2={y(tick)} stroke="currentColor" opacity=".14" /><text x="23" y={y(tick) + 4} textAnchor="end" fontSize="11" fill="currentColor">{tick}</text></g>)}
      {points.map((point, index) => {
        const previous = points[index - 1];
        return point.value === null ? null : <g key={point.date}>{previous && previous.value !== null ? <line x1={previous.x} y1={y(previous.value)} x2={point.x} y2={y(point.value)} stroke="#141969" strokeWidth="2" /> : null}<circle cx={point.x} cy={y(point.value)} r={period > 30 ? 2 : 3.5} fill="#141969"><title>{dateLabel(point.date)}: {scaleLabel(point.value)}</title></circle></g>;
      })}
      <text x="30" y="146" fontSize="11" fill="currentColor">{dateLabel(points[0].date)}</text>
      <text x="600" y="146" fontSize="11" fill="currentColor" textAnchor="end">{dateLabel(points[points.length - 1].date)}</text>
    </svg> : <p className="text-sm text-black/65">Ingen værdier registreret i perioden.</p>}
    <details className="rounded-lg bg-funktion-pale p-3"><summary className="focus-ring cursor-pointer text-sm font-medium text-funktion-blue">Se værdier for hver dag</summary><ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{points.map((point) => <li key={point.date} className="flex items-center justify-between gap-2 rounded-md bg-white px-3 py-2"><span>{dateLabel(point.date)}</span><span className="font-medium">{point.value === null ? "Mangler" : scaleLabel(point.value)}</span></li>)}</ul></details>
  </div>;
}

function DayCard({ day }: { day: EverydayDiary }) {
  return <details className="rounded-2xl border border-funktion-line bg-white p-4 sm:p-5">
    <summary className="focus-ring cursor-pointer font-semibold text-funktion-blue">
      <span className="capitalize">{dateLabel(day.date)}</span><span className="ml-3 text-xs font-medium text-black/65">{day.draft ? "Kladde · " : ""}{day.absence ? "Fravær registreret" : day.practice === true ? "Praktikdag" : day.practice === false ? "Ingen praktik angivet" : "Praktikstatus ukendt"}</span>
    </summary>
    <div className="mt-5 grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2"><Scale label="Træthed, dagsgennemsnit" value={meanScale(day.fatigue)} /><Scale label="Mentalt niveau/angst, dagsgennemsnit" value={meanScale(day.mental)} /></div>
      <Scale label="Smerter" value={day.pain} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-3 rounded-xl bg-funktion-pale p-4"><h3 className="font-semibold text-funktion-blue">Træthed gennem dagen</h3>{dailyTimes.map((label, index) => <Scale key={label} label={label} value={day.fatigue[index]} />)}</div>
        <div className="grid gap-3 rounded-xl bg-funktion-pale p-4"><h3 className="font-semibold text-funktion-blue">Mentalt niveau/angst gennem dagen</h3>{dailyTimes.map((label, index) => <Scale key={label} label={label} value={day.mental[index]} />)}</div>
      </div>
      <div className="rounded-xl border border-funktion-line p-4"><h3 className="flex items-center gap-2 font-semibold text-funktion-blue"><Moon className="h-4 w-4" /> Min søvn</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{day.sleep ?? "Ingen søvnbeskrivelse registreret."}</p><p className="mt-2 text-sm">Gik i seng igen: {day.backToBed === null ? "Ikke registreret" : day.backToBed ? "Ja" : "Nej"}</p></div>
      <div className="rounded-xl border border-funktion-line p-4"><h3 className="flex items-center gap-2 font-semibold text-funktion-blue"><House className="h-4 w-4" /> Personlig pleje</h3>{day.care.length ? <ul className="mt-3 flex flex-wrap gap-2">{day.care.map((item, index) => <li key={index} className="rounded-full bg-funktion-pale px-3 py-1 text-sm">{item}</li>)}</ul> : <p className="mt-2 text-sm text-black/65">Ingen aktiviteter markeret. Det betyder ikke nødvendigvis, at de ikke blev udført.</p>}</div>
      {day.notes.length ? <dl className="grid gap-3 sm:grid-cols-2">{day.notes.map((note) => <div key={note.label} className="rounded-xl border border-funktion-line p-4"><dt className="font-semibold text-funktion-blue">{note.label}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-black/75">{note.text}</dd></div>)}</dl> : null}
      <Link href={`/dagbog/${day.id}`} className="focus-ring inline-flex w-fit items-center gap-2 font-semibold text-funktion-blue underline"><BookOpen className="h-4 w-4" /> Åbn hele dagbogen</Link>
    </div>
  </details>;
}

export default async function EverydayPage({ searchParams }: { searchParams: Promise<{ period?: string; days?: string }> }) {
  const user = await requireUser("citizen");
  const params = await searchParams;
  const period = params.period === "7" ? 7 : params.period === "90" ? 90 : 30;
  const includeDrafts = params.days === "all";
  const today = copenhagenDateKey(new Date());
  const first = addPracticeDays(today, 1 - period);
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Dine oplysninger kan ikke hentes lige nu." };
  let entries: DiaryEntry[] = [];
  let readWarning: string | null = null;
  if (citizen) {
    const supabase = await createClient();
    const result = await supabase.from("diary_entries").select("*").eq("citizen_id", citizen.id).gte("entry_date", first).lte("entry_date", today).order("entry_date", { ascending: false });
    if (result.error) readWarning = "Dine dagbøger kunne ikke hentes.";
    else entries = ((result.data ?? []) as DiaryEntry[]).filter((entry) => entry.citizen_id === citizen.id);
  }
  const allDays = entries.map(everydayDiary);
  const days = allDays.filter((day) => includeDrafts || !day.draft);
  const summary = everydaySummary(days);
  const series = [
    { label: "Træthed", key: "fatigue" as const, read: (day: EverydayDiary) => meanScale(day.fatigue) },
    { label: "Mentalt niveau/angst", key: "mental" as const, read: (day: EverydayDiary) => meanScale(day.mental) },
    { label: "Smerter", key: "pain" as const, read: (day: EverydayDiary) => day.pain }
  ];
  const comparison = [
    { label: "Dage med praktik angivet (uden registreret fravær)", days: days.filter((day) => day.practice === true && !day.absence) },
    { label: "Dage uden praktik angivet (uden registreret fravær)", days: days.filter((day) => day.practice === false && !day.absence) }
  ];
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><HeartPulse className="mb-4 h-8 w-8" aria-hidden="true" /><p className="text-sm text-white/80">Mit personlige overblik</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Min hverdag</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Følg dine egne registreringer om søvn, træthed, smerter og det, der fylder i din hverdag.</p><Link href="/dagbog" className="focus-ring mt-5 inline-flex rounded-xl bg-white px-4 py-3 font-semibold text-funktion-blue">Skriv i min dagbog</Link></header>
    {warning || readWarning ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning ?? readWarning}</p> : null}
    {citizen && !readWarning ? <>
      <section className="grid gap-3 rounded-2xl border border-funktion-line bg-white p-4">
        <h2 className="font-semibold text-funktion-blue">Vælg periode</h2>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">Periode<select name="period" defaultValue={String(period)} className="focus-ring rounded-lg border border-funktion-line bg-white p-3"><option value="7">Seneste 7 dage</option><option value="30">Seneste 30 dage</option><option value="90">Seneste 90 dage</option></select></label>
          <label className="grid gap-1 text-sm">Registreringer<select name="days" defaultValue={includeDrafts ? "all" : "completed"} className="focus-ring rounded-lg border border-funktion-line bg-white p-3"><option value="completed">Uden kladder</option><option value="all">Inkl. kladder</option></select></label>
          <button type="submit" className="focus-ring rounded-lg bg-funktion-blue px-5 py-3 font-semibold text-white">Vis periode</button>
        </form>
        <p className="text-sm text-black/65">{days.length} viste dagbøger · {allDays.length} registrerede dage af {period} kalenderdage · {allDays.filter((day) => day.draft).length} kladder.</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Gennemsnitlig træthed" value={summary.fatigue} count={summary.fatigueDays} />
        <SummaryCard label="Gennemsnitligt mentalt niveau/angst" value={summary.mental} count={summary.mentalDays} />
        <SummaryCard label="Gennemsnitlige smerter" value={summary.pain} count={summary.painDays} />
      </div>
      <section className="grid gap-4 rounded-2xl border border-funktion-line bg-white p-4 sm:p-6">
        <h2 className="text-xl font-semibold text-funktion-blue">Mine registreringer over tid</h2>
        <p className="text-sm text-black/65">Daglige gennemsnit af de udfyldte værdier. Tomme felter og dage uden registrering tæller ikke som nul.</p>
        {series.map((metric) => <EverydayTrend key={metric.key} label={metric.label} days={days} read={metric.read} first={first} period={period} />)}
      </section>
      <section className="grid gap-4 rounded-2xl border border-funktion-line bg-white p-4 sm:p-6">
        <h2 className="text-xl font-semibold text-funktion-blue">Praktikdage og øvrige dage</h2>
        <p className="text-sm leading-6 text-black/70">Sammenlign dine egne registreringer. Tallene viser ikke, at praktikken er årsag til forskellene.</p>
        <div className="grid gap-3 sm:grid-cols-2">{comparison.map((group) => { const stats = everydaySummary(group.days); return <div key={group.label} className="grid gap-3 rounded-xl border border-funktion-line p-4"><h3 className="font-semibold text-funktion-blue">{group.label}</h3><p className="text-xs text-black/65">{group.days.length} dage</p><Scale label={`Træthed (${stats.fatigueDays} dage)`} value={stats.fatigue} /><Scale label={`Mentalt niveau/angst (${stats.mentalDays} dage)`} value={stats.mental} /><Scale label={`Smerter (${stats.painDays} dage)`} value={stats.pain} /></div>; })}</div>
      </section>
      <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">Mine dage</h2><p className="text-sm text-black/65">{summary.sleepDays} dage med søvnbeskrivelse. Åbn en dag for at se dine oprindelige noter og skalaer.</p>{days.length ? days.map((day) => <DayCard key={day.id} day={day} />) : <p className="rounded-xl border border-funktion-line p-5">Ingen dagbøger i det valgte filter.</p>}</section>
      <p className="rounded-xl bg-funktion-pale p-4 text-sm leading-6 text-black/75">Skalaerne gengiver dine egne værdier. Gennemsnit vægter registrerede dage lige meget. Favn360 udleder ikke diagnoser, arbejdsevne eller årsagssammenhænge af disse tal.</p>
    </> : null}
  </div></AppShell>;
}
