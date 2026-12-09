import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Target } from "lucide-react";
import { GoalForm, RemovePersonalItem } from "@/components/PersonalToolsForms";

type Goal = { id: string; goal_type: string | null; custom_goal: string | null; active: boolean; created_at: string };
export default async function GoalsPage() {
  const user = await requireUser("citizen");
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Databasen er ikke tilgængelig." };
  let goals: Goal[] = [];
  let readError = false;
  if (citizen) {
    const supabase = await createClient();
    const result = await supabase.from("citizen_goals").select("id,goal_type,custom_goal,active,created_at").eq("citizen_id", citizen.id).order("created_at", { ascending: false });
    readError = Boolean(result.error);
    goals = (result.data ?? []) as Goal[];
  }
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><Target className="mb-4 h-8 w-8" /><h1 className="text-3xl font-semibold">Mine mål</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Det er dig, der bestemmer, hvad du vil arbejde hen imod. Dine mål behøver ikke handle om beskæftigelse.</p><Link href="/udvikling" className="focus-ring mt-5 inline-flex rounded-xl bg-white px-4 py-3 font-semibold text-funktion-blue">Min udvikling</Link></header>
    {warning || readError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning ?? "Dine mål kunne ikke hentes."}</p> : null}
    {citizen && !readError ? <><div className="grid gap-3 sm:grid-cols-2">{[["Aktive mål",goals.filter(g=>g.active).length],["Ikke-aktive mål",goals.filter(g=>!g.active).length]].map(([label,count])=><div key={label} className="rounded-xl border border-funktion-line p-5"><p className="text-sm text-black/65">{label}</p><p className="mt-2 text-3xl font-semibold text-funktion-blue">{count}</p></div>)}</div>
    <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">Mine registrerede mål</h2>{goals.length ? goals.map(goal=><article key={goal.id} className="grid gap-3 rounded-xl border border-funktion-line p-5"><div><p className="text-xs font-medium text-black/65">{goal.active ? "Aktivt mål" : "Ikke aktivt"}</p><h3 className="mt-1 whitespace-pre-wrap break-words font-semibold text-funktion-blue">{goal.custom_goal || goal.goal_type || "Mål uden titel"}</h3><p className="mt-1 text-xs text-black/65">Oprettet {new Date(goal.created_at).toLocaleDateString("da-DK",{timeZone:"Europe/Copenhagen"})}</p></div><RemovePersonalItem id={goal.id} type="goal" /></article>) : <p className="rounded-xl border border-funktion-line p-4">Ingen mål registreret endnu.</p>}</section>
    <section className="grid gap-4 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Tilføj et mål</h2><GoalForm /><p className="text-xs leading-5 text-black/65">Målene bruger samme data som introduktionsprofilen. De kan være tilgængelige for en tilknyttet partsrepræsentant efter de eksisterende adgangspolitikker. Redigering og markering som opnået kræver en senere databaseopdatering.</p></section></> : null}
  </div></AppShell>;
}
