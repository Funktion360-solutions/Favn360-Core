import Link from "next/link";
import { UsersRound, ShieldCheck, Clock, MessageCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";

type Relation = { id: string; representative_id: string; status: string; started_at: string | null; ended_at: string | null };
type Request = { id: string; representative_id: string; status: string; created_at: string; handled_at: string | null; message: string | null };
type Representative = { id: string; display_name: string; company_name: string | null; city: string | null; area: string | null };
const labels: Record<string, string> = { active: "Aktiv", pending: "Afventer", accepted: "Accepteret", rejected: "Afvist", cancelled: "Annulleret", ended: "Afsluttet", suspended: "Suspenderet" };
function date(value: string | null) { return value ? new Date(value).toLocaleDateString("da-DK", { timeZone: "Europe/Copenhagen" }) : "Ikke angivet"; }

export default async function MyRepresentativePage({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  const params = await searchParams;
  const errors: Record<string, string> = { profile: "Din profil er ikke tilgængelig.", invalid: "Anmodningen er ugyldig eller for lang.", unavailable: "Partsrepræsentanten modtager ikke nye anmodninger lige nu.", read: "Anmodninger og tilknytninger kunne ikke kontrolleres.", active: "Du har allerede en aktiv tilknytning.", pending: "Du har allerede sendt en anmodning til denne partsrepræsentant.", send: "Anmodningen kunne ikke sendes." };
  const user = await requireUser("citizen");
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Databasen er ikke tilgængelig." };
  let links: Relation[] = [];
  let requests: Request[] = [];
  let profiles: Representative[] = [];
  let readError = false;
  if (citizen) {
    const supabase = await createClient();
    const [relations, history] = await Promise.all([
      supabase.from("citizen_representative_links").select("id,representative_id,status,started_at,ended_at").eq("citizen_id", citizen.id).order("created_at", { ascending: false }),
      supabase.from("representative_requests").select("id,representative_id,status,created_at,handled_at,message").eq("citizen_id", citizen.id).order("created_at", { ascending: false })
    ]);
    readError = Boolean(relations.error || history.error);
    if (!readError) {
      links = (relations.data ?? []) as Relation[];
      requests = (history.data ?? []) as Request[];
      const ids = [...new Set([...links, ...requests].map((row) => row.representative_id))];
      if (ids.length) {
        const result = await supabase.from("representative_profiles").select("id,display_name,company_name,city,area").in("id", ids);
        profiles = (result.data ?? []) as Representative[];
      }
    }
  }
  const active = links.filter((link) => link.status === "active");
  const pending = requests.filter((request) => request.status === "pending");
  const profileName = (id: string) => profiles.find((profile) => profile.id === id)?.display_name ?? "Partsrepræsentant (profil ikke tilgængelig)";
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><UsersRound className="mb-4 h-8 w-8" aria-hidden="true" /><p className="text-sm text-white/80">Mit samarbejde</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Min partsrepræsentant</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Favn360 er dit eget værktøj. Du kan bruge dagbogen uden at have en partsrepræsentant.</p><Link href="/find-partsrepraesentant" className="focus-ring mt-5 inline-flex rounded-xl bg-white px-4 py-3 font-semibold text-funktion-blue">Find en partsrepræsentant</Link></header>
    {params.error && Object.hasOwn(errors, params.error) ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{errors[params.error]}</p> : null}
    {params.sent === "1" ? <p role="status" className="rounded-xl bg-funktion-pale p-4 text-funktion-blue">Anmodningen er sendt. Se status nedenfor.</p> : null}
    {warning || readError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning ?? "Samarbejdsoplysningerne kunne ikke hentes. Der kan stadig være en aktiv tilknytning."}</p> : null}
    {citizen && !readError ? <>
      <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">Mit aktive samarbejde</h2>{active.length ? active.map((link) => <article key={link.id} className="rounded-2xl border border-funktion-line bg-white p-5"><p className="text-sm font-medium text-funktion-blue">Aktiv tilknytning</p><h3 className="mt-2 text-xl font-semibold">{profileName(link.representative_id)}</h3><p className="mt-2 text-sm text-black/70">Tilknyttet siden {date(link.started_at)}</p><p className="mt-3 flex items-center gap-2 text-sm"><MessageCircle className="h-4 w-4" /> Beskeder findes i portalens topmenu. Del ikke fortrolige oplysninger, før adgangsforholdene er afklaret.</p><Link href="/moeder" className="focus-ring mt-4 inline-flex rounded-lg border border-funktion-line px-4 py-3 font-semibold text-funktion-blue">Mine møder</Link></article>) : <div className="rounded-2xl border border-funktion-line bg-white p-5"><h3 className="font-semibold">Ingen aktiv tilknytning registreret</h3><p className="mt-2 text-sm text-black/70">Du kan fortsat bruge alle dine personlige værktøjer.</p></div>}</section>
      <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">Mine anmodninger</h2><p className="text-sm text-black/65">{pending.length} afventer svar.</p>{requests.length ? requests.map((request) => <article key={request.id} className="rounded-xl border border-funktion-line p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-funktion-blue">{profileName(request.representative_id)}</h3><span className="rounded-full bg-funktion-pale px-3 py-1 text-xs font-medium">{labels[request.status] ?? request.status}</span></div><p className="mt-2 flex items-center gap-2 text-sm text-black/65"><Clock className="h-4 w-4" /> Sendt {date(request.created_at)}{request.handled_at ? " · Behandlet " + date(request.handled_at) : ""}</p>{request.message ? <details className="mt-3"><summary className="focus-ring cursor-pointer text-sm font-medium">Min besked</summary><p className="mt-2 whitespace-pre-wrap break-words text-sm">{request.message}</p></details> : null}</article>) : <p className="rounded-xl border border-funktion-line p-4 text-sm">Ingen anmodninger registreret.</p>}</section>
      <section className="grid gap-3 rounded-2xl border border-funktion-line p-5"><h2 className="flex items-center gap-2 text-xl font-semibold text-funktion-blue"><ShieldCheck className="h-5 w-5" /> Adgang og samarbejde</h2><p className="text-sm leading-6">En aktiv tilknytning kan give partsrepræsentanten adgang til oplysninger om dit forløb, dagbøger, dokumenter og aftaler i henhold til systemets eksisterende adgangspolitikker. En tilknytning i Favn360 er ikke i sig selv en fuldmagt til at handle på dine vegne uden for systemet.</p><p className="text-sm leading-6">Individuel dokumentdeling og selvbetjent afslutning af tilknytning er endnu ikke tilgængelig. Du kan kontakte Favn360s support for hjælp til at afslutte samarbejdet. En ændring af et samtykkefelt alene er ikke en garanti for, at adgangen er tilbagekaldt.</p><Link href="/feedback-beta" className="focus-ring w-fit font-semibold text-funktion-blue underline">Kontakt via feedback</Link></section>
      {links.some((link) => link.status !== "active") ? <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">Tilknytningshistorik</h2>{links.filter((link) => link.status !== "active").map((link) => <article key={link.id} className="rounded-xl border border-funktion-line p-4"><h3 className="font-semibold">{profileName(link.representative_id)} · {labels[link.status] ?? link.status}</h3><p className="mt-1 text-sm text-black/65">{date(link.started_at)} – {date(link.ended_at)}</p></article>)}</section> : null}
    </> : null}
  </div></AppShell>;
}
