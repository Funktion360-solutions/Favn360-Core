import Link from "next/link";
import { BookOpen, ChevronRight, PenLine } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { requireUser } from "@/lib/auth";
import { fetchCitizenDiaryEntries, isDiaryLocked } from "@/lib/diary-data";
import { copenhagenDateKey } from "@/app/kalender/time";
import { DiaryForm } from "./DiaryForm";

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser("citizen");
  const { data: entries, warning } = await fetchCitizenDiaryEntries();
  const today = copenhagenDateKey(new Date());
  const current = entries.find((entry) => entry.entry_date === today);
  const { month } = await searchParams;
  const months = Array.from(new Set(entries.map((entry) => entry.entry_date.slice(0, 7))));
  const selectedMonth = month && months.includes(month) ? month : "";
  const visible = selectedMonth ? entries.filter((entry) => entry.entry_date.startsWith(selectedMonth)) : entries;
  const formatDate = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Copenhagen" });

  return (
    <AppShell user={user}>
      <div className="mx-auto grid max-w-4xl gap-6">
        <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8">
          <BookOpen className="mb-4 h-8 w-8" aria-hidden="true" />
          <p className="text-sm text-white/80">{formatDate(today)}</p>
          <h1 className="mt-2 text-3xl font-semibold">Min dagbog</h1>
          <p className="mt-3 max-w-xl leading-7 text-white/90">Her er plads til dine egne oplevelser, både i praktik og derhjemme. Skriv det, der er relevant for dig.</p>
          <a href="#historik" className="focus-ring mt-5 inline-flex rounded-lg bg-white px-4 py-3 font-semibold text-funktion-blue">Se tidligere dagbøger</a>
        </header>
        {warning ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning}</p> : null}
        {current ? (
          <section className="rounded-2xl border border-funktion-line bg-white p-6 shadow-calm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-funktion-blue">Dagens dagbog</h2>
              <StatusBadge status={current.status} />
            </div>
            <p className="mt-3 text-black/70">Du har allerede en registrering for i dag. Åbn den i stedet for at oprette en ny.</p>
            <Link href={isDiaryLocked(current) ? `/dagbog/${current.id}` : `/dagbog/${current.id}/rediger`} className="focus-ring mt-4 inline-flex items-center gap-2 rounded-lg bg-funktion-blue px-5 py-3 font-semibold text-white">
              <PenLine className="h-5 w-5" aria-hidden="true" />{isDiaryLocked(current) ? "Se dagbog" : "Fortsæt min dagbog"}
            </Link>
          </section>
        ) : !warning ? <DiaryForm /> : <p className="rounded-xl border border-funktion-line bg-white p-4">Genindlæs siden, når dine registreringer kan hentes igen.</p>}
        <section id="historik" className="scroll-mt-4 rounded-2xl border border-funktion-line bg-white p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-funktion-blue">Tidligere registreringer</h2>
          <form method="get" className="my-4 flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm font-medium">Måned
              <select name="month" defaultValue={selectedMonth} className="focus-ring rounded-lg border border-funktion-line bg-white px-3 py-3">
                <option value="">Alle måneder</option>
                {months.map((key) => <option key={key} value={key}>{new Date(key + "-01T12:00:00Z").toLocaleDateString("da-DK", { month: "long", year: "numeric", timeZone: "Europe/Copenhagen" })}</option>)}
              </select>
            </label>
            <button type="submit" className="focus-ring rounded-lg border border-funktion-line px-4 py-3 font-semibold text-funktion-blue">Vis</button>
          </form>
          <p className="mb-3 text-sm text-black/65">{visible.length} registreringer</p>
          {visible.length ? <ul className="grid gap-2">{visible.map((entry) => (
            <li key={entry.id}>
              <Link href={`/dagbog/${entry.id}`} className="focus-ring flex flex-wrap items-center gap-3 rounded-xl border border-funktion-line p-4 hover:bg-funktion-pale">
                <BookOpen className="h-5 w-5 text-funktion-blue" aria-hidden="true" />
                <span className="min-w-0 flex-1 font-medium">{formatDate(entry.entry_date)}</span>
                <StatusBadge status={entry.status} />
                <ChevronRight className="h-4 w-4 text-funktion-blue" aria-hidden="true" />
              </Link>
            </li>
          ))}</ul> : <p className="rounded-lg bg-funktion-pale p-4 text-sm">Ingen registreringer i den valgte periode.</p>}
        </section>
      </div>
    </AppShell>
  );
}
