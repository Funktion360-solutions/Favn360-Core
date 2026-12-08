"use client";

import { useState } from "react";
import Link from "next/link";

// Invented examples only. This route never reads or writes citizen records.
const entries = [
  { id: 1, date: "Mandag 9. november", minutes: 150, tasks: "Sortering og pakning", support: "Mundtlig instruktion og to planlagte pauser", observation: "Jeg kunne fortsætte efter en pause, men havde brug for ro resten af eftermiddagen.", energy: 2 },
  { id: 2, date: "Onsdag 11. november", minutes: 120, tasks: "Pakning ved arbejdsbord", support: "Afgrænsede opgaver og mulighed for ekstra pause", observation: "Jeg gik tidligere hjem end planlagt. Det var svært at holde koncentrationen.", energy: 1 },
  { id: 3, date: "Fredag 13. november", minutes: 150, tasks: "Sortering af materialer", support: "Skriftlig opgaveliste og faste pauser", observation: "Den tydelige opgaveliste hjalp mig. Jeg havde stadig behov for restitution bagefter.", energy: 3 },
  { id: 4, date: "Mandag 16. november", minutes: 150, tasks: "Pakning og klargøring", support: "Skriftlig instruktion og faste pauser", observation: "Jeg kunne gennemføre den aftalte tid, men valgte at aflyse en aktivitet hjemme.", energy: 2 },
  { id: 5, date: "Onsdag 18. november", minutes: 90, tasks: "Sortering", support: "Skærmet arbejdsplads og ekstra pauser", observation: "Jeg blev hurtigt træt og afsluttede efter halvanden time.", energy: 1 },
  { id: 6, date: "Fredag 20. november", minutes: 150, tasks: "Pakning", support: "Én opgave ad gangen og faste pauser", observation: "Jeg gennemførte med pauser. Jeg oplevede mere overskud end onsdag.", energy: 3 },
] as const;

export default function SyntheticDemoPage() {
  const [period, setPeriod] = useState<"all" | "first" | "second">("all");
  const [view, setView] = useState<"diary" | "report">("diary");
  const visible = period === "all" ? entries : period === "first" ? entries.slice(0, 3) : entries.slice(3);
  const minutes = visible.reduce<number>((sum, entry) => sum + entry.minutes, 0);
  const planned = visible.length * 150;
  const duration = (value: number) => `${Math.floor(value / 60)} t. ${value % 60} min.`;
  const periodLabel = period === "all" ? "9.–20. november 2026" : period === "first" ? "9.–13. november 2026" : "16.–20. november 2026";

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="text-xl font-bold text-funktion-blue focus-ring">Favn360</Link>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">Fiktiv demonstrationscase</span>
        </header>
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <p className="text-sm font-semibold text-funktion-blue">Borgerens perspektiv · Eksempel på praktikforløb</p>
          <h1 className="mt-3 text-3xl font-semibold">Fra dagbog til samlet dokumentation</h1>
          <p className="mt-3 max-w-3xl leading-7 text-slate-700">Se hvordan en borgers egne registreringer kan give overblik over fremmøde, støttebehov, belastning og restitution. Casen er opdigtet. Ingen personoplysninger indsamles, og der anvendes ingen AI, login eller database på denne side.</p>
          <div className="mt-6">
            <label htmlFor="demo-period" className="block text-sm font-medium">Vis periode</label>
            <select id="demo-period" value={period} onChange={(event) => {
              const value = event.target.value;
              if (value === "all" || value === "first" || value === "second") setPeriod(value);
            }} className="focus-ring mt-2 rounded-md border border-slate-300 bg-white px-3 py-2">
              <option value="all">Hele perioden</option>
              <option value="first">Uge 46</option>
              <option value="second">Uge 47</option>
            </select>
          </div>
        </section>

        <dl aria-live="polite" className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { label: "Registreringer", value: String(visible.length) },
            { label: "Registreret fremmøde", value: duration(minutes) },
            { label: "Planlagt fremmøde", value: duration(planned) },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-slate-200 bg-white p-5">
              <dt className="text-sm text-slate-600">{item.label}</dt>
              <dd className="mt-2 text-2xl font-semibold">{item.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Vælg visning">
          <button type="button" aria-pressed={view === "diary"} onClick={() => setView("diary")} className={`focus-ring rounded-md border px-4 py-2 font-medium ${view === "diary" ? "border-funktion-blue bg-funktion-blue text-white" : "border-slate-300 bg-white"}`}>Dagbog</button>
          <button type="button" aria-pressed={view === "report"} onClick={() => setView("report")} className={`focus-ring rounded-md border px-4 py-2 font-medium ${view === "report" ? "border-funktion-blue bg-funktion-blue text-white" : "border-slate-300 bg-white"}`}>Periodeoverblik</button>
        </div>

        {view === "diary" ? (
          <section aria-label="Dagbogsregistreringer" className="mt-4 grid gap-4">
            {visible.map((entry) => (
              <article key={entry.id} className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-lg font-semibold">{entry.date}</h2>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div><dt className="text-sm text-slate-600">Fremmøde</dt><dd>{duration(entry.minutes)}</dd></div>
                  <div><dt className="text-sm text-slate-600">Selvoplevet energi efter praktik</dt><dd>{entry.energy} af 5 (1 = meget lav, 5 = høj)</dd></div>
                  <div><dt className="text-sm text-slate-600">Opgaver</dt><dd>{entry.tasks}</dd></div>
                  <div><dt className="text-sm text-slate-600">Støtte og hensyn</dt><dd>{entry.support}</dd></div>
                </dl>
                <p className="mt-4 border-l-4 border-slate-300 pl-4 leading-7"><span className="block text-sm font-medium text-slate-600">Borgerens egen beskrivelse</span>{entry.observation}</p>
              </article>
            ))}
          </section>
        ) : (
          <section className="mt-4 rounded-lg border border-slate-200 bg-white p-6" aria-label="Periodeoverblik">
            <h2 className="text-xl font-semibold">Dokumentation for {periodLabel}</h2>
            <p className="mt-3 leading-7">Der er registreret {duration(minutes)} fremmøde ud af {duration(planned)} planlagt tid. {visible.filter((entry) => entry.minutes < 150).length} af {visible.length} registreringer viser kortere fremmøde end planlagt.</p>
            <h3 className="mt-6 font-semibold">Registrerede støttebehov og hensyn</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              {visible.map((entry) => <li key={entry.id}><span className="font-medium">{entry.date}:</span> {entry.support}</li>)}
            </ul>
            <h3 className="mt-6 font-semibold">Borgerens beskrivelser</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              {visible.map((entry) => <li key={entry.id}>{entry.observation}</li>)}
            </ul>
            <p className="mt-6 rounded-md bg-slate-100 p-4 text-sm leading-6">Dette er et deskriptivt overblik over fiktive registreringer, ikke en socialfaglig vurdering, en vurdering af arbejdsevne eller en anbefaling om en ydelse. Fremmøde alene dokumenterer ikke bæredygtig funktionsevne.</p>
          </section>
        )}
        <footer className="mt-8 border-t border-slate-200 pt-4 text-sm text-slate-600">Favn360 · Demonstration med udelukkende opdigtede oplysninger. Ingen data gemmes.</footer>
      </div>
    </main>
  );
}
