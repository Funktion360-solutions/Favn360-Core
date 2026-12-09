import Link from "next/link";
import { ChartNoAxesCombined, Target, BookOpen, HeartPulse, BriefcaseBusiness } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { copenhagenDateKey } from "@/app/kalender/time";
import { addPracticeDays } from "@/lib/practice-overview";
import { everydayDiary, everydaySummary } from "@/lib/everyday-overview";
import type { DiaryEntry } from "@/types/database";

function label(value: number | null) { return value === null ? "Ikke registreret" : value.toLocaleString("da-DK") + " / 10"; }

export default async function ProgressPage() {
  const user = await requireUser("citizen");
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Databasen er ikke tilgængelig." };
  const today = copenhagenDateKey(new Date());
  const first = addPracticeDays(today, -59);
  const recent = addPracticeDays(today, -29);
  let entries: DiaryEntry[] = [];
  let goals: { id: string; goal_type: string | null; custom_goal: string | null }[] = [];
  let diaryError = false, goalsError = false;
  if (citizen) {
    const supabase = await createClient();
    const [diary, goalResult] = await Promise.all([
      supabase.from("diary_entries").select("*").eq("citizen_id", citizen.id).gte("entry_date", first).lte("entry_date", today).neq("status", "draft").order("entry_date", { ascending: false }),
      supabase.from("citizen_goals").select("id,goal_type,custom_goal").eq("citizen_id", citizen.id).eq("active", true).order("created_at", { ascending: false })
    ]);
    diaryError = Boolean(diary.error);
    goalsError = Boolean(goalResult.error);
    entries = ((diary.data ?? []) as DiaryEntry[]).filter(entry=>entry.citizen_id===citizen.id);
    goals = goalResult.data ?? [];
  }
  const currentDays = entries.filter(entry=>entry.entry_date>=recent).map(everydayDiary);
  const previousDays = entries.filter(entry=>entry.entry_date<recent).map(everydayDiary);
  const current = everydaySummary(currentDays);
  const previous = everydaySummary(previousDays);
  const rows = [
    { title: "Træthed", current: current.fatigue, previous: previous.fatigue, count: current.fatigueDays, oldCount: previous.fatigueDays },
    { title: "Mentalt niveau/angst", current: current.mental, previous: previous.mental, count: current.mentalDays, oldCount: previous.mentalDays },
    { title: "Smerter", current: current.pain, previous: previous.pain, count: current.painDays, oldCount: previous.painDays }
  ];
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><ChartNoAxesCombined className="mb-4 h-8 w-8" /><h1 className="text-3xl font-semibold">Min udvikling</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Følg dine egne registreringer og mål i dit eget tempo. Din udvikling kan ikke beskrives med én samlet karakter.</p></header>
    {warning ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning}</p> : null}
    {citizen ? <>
      <section className="grid gap-3 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Mine mål</h2>{goalsError ? <p role="alert">Målene kunne ikke hentes.</p> : goals.length ? goals.map(goal=><div key={goal.id} className="rounded-lg bg-funktion-pale p-3 break-words">{goal.custom_goal || goal.goal_type || "Mål uden titel"}</div>) : <p className="text-sm text-black/65">Du har ikke angivet aktive mål.</p>}<Link href="/maal" className="focus-ring inline-flex w-fit items-center gap-2 font-semibold text-funktion-blue underline"><Target className="h-4 w-4" /> Se mine mål</Link></section>
      <section className="grid gap-4 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">To perioder i min dagbog</h2>{diaryError ? <p role="alert">Dagbøgerne kunne ikke hentes.</p> : <><p className="text-sm leading-6 text-black/70">Seneste 30 kalenderdage ({recent} – {today}) sammenlignet med de foregående 30 kalenderdage ({first} – {addPracticeDays(recent,-1)}). Kladder er udeladt.</p><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-funktion-pale p-4"><p className="text-sm">Seneste periode</p><p className="mt-1 text-2xl font-semibold text-funktion-blue">{currentDays.length} registreringer</p></div><div className="rounded-xl bg-funktion-pale p-4"><p className="text-sm">Foregående periode</p><p className="mt-1 text-2xl font-semibold text-funktion-blue">{previousDays.length} registreringer</p></div></div>{rows.map(row=><article key={row.title} className="grid gap-3 rounded-xl border border-funktion-line p-4"><h3 className="font-semibold">{row.title}</h3>{[{name:"Seneste 30 dage",value:row.current,count:row.count},{name:"Foregående 30 dage",value:row.previous,count:row.oldCount}].map(item=><div key={item.name} className="grid gap-1"><div className="flex flex-wrap justify-between gap-2 text-sm"><span>{item.name} · {item.count} dage</span><strong>{label(item.value)}</strong></div><div aria-hidden="true" className="h-2 rounded-full bg-funktion-pale">{item.value !== null ? <div className="h-full rounded-full bg-funktion-blue" style={{width:item.value*10+"%"}} /> : null}</div></div>)}</article>)}<p className="text-sm leading-6 text-black/70">Gennemsnittene bygger kun på registrerede værdier. Perioder med få eller forskellige registreringer kan ikke nødvendigvis sammenlignes. Tallene er ikke en vurdering af, om du har nået dine mål.</p></>}</section>
      <section className="grid gap-3 sm:grid-cols-3">{[{href:"/dagbog",title:"Mine refleksioner",icon:BookOpen},{href:"/hverdag",title:"Min hverdag",icon:HeartPulse},{href:"/praktik",title:"Min praktik",icon:BriefcaseBusiness}].map(({href,title,icon:Icon})=><Link key={href} href={href} className="focus-ring grid gap-2 rounded-xl border border-funktion-line p-4 font-semibold text-funktion-blue"><Icon className="h-6 w-6" />{title}</Link>)}</section>
    </>:null}
  </div></AppShell>;
}
