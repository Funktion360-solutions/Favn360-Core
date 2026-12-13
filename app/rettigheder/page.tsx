import Link from "next/link";
import { ShieldCheck, FileText, UserRound, UsersRound, Mail } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

type Preferences = { accepted_at: string; data_processing: boolean; representative_sharing: boolean; ai_analysis: boolean; notifications: boolean };

export default async function RightsPage() {
  const user = await requireUser("citizen");
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Databasen er ikke tilgængelig." };
  let preferences: Preferences | null = null;
  let readError = false;
  if (citizen) {
    const supabase = await createClient();
    const result = await supabase.from("citizen_consents").select("accepted_at,data_processing,representative_sharing,ai_analysis,notifications").eq("citizen_id", citizen.id).order("accepted_at", { ascending: false }).limit(1).maybeSingle();
    readError = Boolean(result.error);
    preferences = result.data as Preferences | null;
  }
  const options = preferences ? [
    { title: "Registreret valg vedrørende databehandling", value: preferences.data_processing },
    { title: "Registreret valg vedrørende deling med partsrepræsentant", value: preferences.representative_sharing },
    { title: "Registreret valg vedrørende Favn360 Analyse", value: preferences.ai_analysis },
    { title: "Registreret valg vedrørende notifikationer", value: preferences.notifications }
  ] : [];
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><ShieldCheck className="mb-4 h-8 w-8" /><h1 className="text-3xl font-semibold">Mine rettigheder</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Find information om dine oplysninger, dine registrerede valg og kontaktmuligheder i Favn360.</p></header>
    {warning ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning}</p> : null}
    <section className="grid gap-3 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Mine registrerede valg</h2>{readError ? <p role="alert">Dine valg kunne ikke hentes.</p> : preferences ? <><p className="text-sm text-black/65">Seneste registrering: {new Date(preferences.accepted_at).toLocaleString("da-DK",{timeZone:"Europe/Copenhagen"})}</p><dl className="grid gap-2">{options.map(option=><div key={option.title} className="flex flex-wrap justify-between gap-2 rounded-lg bg-funktion-pale p-3"><dt className="text-sm">{option.title}</dt><dd className="text-sm font-semibold">{option.value === true ? "Ja" : option.value === false ? "Nej" : "Ikke angivet"}</dd></div>)}</dl></> : <p className="text-sm">Ingen registrerede valg kunne vises.</p>}<p className="text-sm leading-6 text-black/70">Dette er et læseoverblik over introduktionsprofilens registrerede felter. Det viser ikke de effektive adgangsrettigheder. Ændringer, tilbagekaldelse og adgang til enkeltoplysninger skal håndteres særskilt.</p><Link href="/min-partsrepraesentant" className="focus-ring w-fit font-semibold text-funktion-blue underline">Se mine tilknytninger</Link></section>
    <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">Mine oplysninger og henvendelser</h2><div className="grid gap-3 sm:grid-cols-2">{[
      {href:"/profil",title:"Mine profiloplysninger",text:"Se din profil.",icon:UserRound},
      {href:"/dokumenter",title:"Mine dokumenter og rapporter",text:"Se og eksporter tilgængelig dokumentation. PDF-rapporter er ikke en fuldstændig dataeksport.",icon:FileText},
      {href:"/min-partsrepraesentant",title:"Mine samarbejder",text:"Se relationer og anmodninger.",icon:UsersRound},
      {href:"/kontakt",title:"Kontakt Favn360",text:"Spørg om indsigt, rettelse, sletning eller andre henvendelser om personoplysninger. Undlad følsomme oplysninger i almindelig e-mail.",icon:Mail}
    ].map(({href,title,text,icon:Icon})=><Link key={href} href={href} className="focus-ring grid gap-2 rounded-xl border border-funktion-line p-4"><Icon className="h-6 w-6 text-funktion-blue" /><span className="font-semibold text-funktion-blue">{title}</span><span className="text-sm leading-6 text-black/70">{text}</span></Link>)}</div></section>
    <section className="grid gap-3 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Læs mere</h2><Link href="/privatlivspolitik" className="focus-ring text-funktion-blue underline">Favn360s privatlivspolitik</Link><Link href="/sikkerhed-og-data" className="focus-ring text-funktion-blue underline">Favn360s information om sikkerhed og data</Link><p className="text-sm text-black/65">Favn360 er ikke en myndighed. Denne side er et overblik over platformen, ikke en juridisk vurdering af din kommunale sag.</p></section>
  </div></AppShell>;
}
