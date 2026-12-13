import Link from "next/link";
import { FolderOpen, FileText } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DocumentLibrary } from "@/components/DocumentLibrary";
import { DocumentUpload } from "@/components/DocumentUpload";
import { PdfExportModal } from "@/components/PdfExportModal";
import { fetchPdfExportsForCitizen } from "@/lib/pdf-export-data";
import { getCitizenByUserId } from "@/lib/citizens";
import { requireUser } from "@/lib/auth";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { CitizenDocument } from "@/lib/document-center";

export default async function DocumentsPage() {
  const user = await requireUser("citizen");
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Databasen er ikke tilgængelig." };
  let documents: CitizenDocument[] = [];
  let readWarning: string | null = null;
  if (citizen) {
    const supabase = await createClient();
    const result = await supabase.from("documents").select("id,citizen_id,uploaded_by,title,category,file_name,mime_type,file_size,created_at").eq("citizen_id", citizen.id).order("created_at", { ascending: false });
    if (result.error) readWarning = "Dine dokumenter kunne ikke hentes.";
    else documents = ((result.data ?? []) as CitizenDocument[]).filter((document) => document.citizen_id === citizen.id);
  }
  const history = await fetchPdfExportsForCitizen(citizen?.id ?? null);
  const exports = history.data.filter((item) => item.citizen_id === citizen?.id);
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><FolderOpen className="mb-4 h-8 w-8" aria-hidden="true" /><p className="text-sm text-white/80">Mit dokumentationscenter</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Mine dokumenter</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Saml dine dokumenter og lav rapporter fra dine egne registreringer.</p><div className="mt-5 flex flex-wrap gap-3"><a href="#upload" className="focus-ring rounded-xl bg-white px-4 py-3 font-semibold text-funktion-blue">Tilføj dokument</a><a href="#rapporter" className="focus-ring rounded-xl border border-white px-4 py-3 font-semibold text-white">Mine rapporter</a></div></header>
    {warning ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning}</p> : null}
    {citizen ? <>
      <section id="upload" className="grid gap-3 rounded-2xl border border-funktion-line bg-white p-5"><h2 className="text-xl font-semibold text-funktion-blue">Tilføj dokument</h2><p className="text-sm leading-6 text-black/70">Dokumenterne knyttes til din borgerprofil. Eksisterende adgang for en tilknyttet partsrepræsentant kan også omfatte dokumenter. Upload kun filer, som du ønsker at opbevare på profilen.</p><DocumentUpload citizenId={citizen.id} /></section>
      <section className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">Mit dokumentbibliotek</h2>{readWarning ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{readWarning}</p> : <DocumentLibrary documents={documents} userId={user.id} />}</section>
      <section id="rapporter" className="grid gap-4 rounded-2xl border border-funktion-line bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold text-funktion-blue">Mine rapporter</h2><p className="mt-1 text-sm text-black/65">Vælg selv dokumenttype, periode og indhold.</p></div><PdfExportModal citizenId={citizen.id} citizenName={citizen.citizen_name} /></div><div className="grid gap-3 sm:grid-cols-2"><Link href="/dagbog" className="focus-ring rounded-lg border border-funktion-line p-3 font-medium text-funktion-blue">Mine dagbøger</Link><Link href="/praktik" className="focus-ring rounded-lg border border-funktion-line p-3 font-medium text-funktion-blue">Mit praktikoverblik</Link></div><h3 className="font-semibold text-funktion-blue">Eksporthistorik</h3><p className="text-sm leading-6 text-black/70">Historikken registrerer tidligere eksporter. Den oprindelige PDF kan ikke nødvendigvis hentes igen fra Favn360. Gem din download på en enhed, du har tillid til, eller upload den som et dokument.</p>{history.warning ? <p role="alert" className="text-sm text-amber-900">{history.warning}</p> : exports.length ? exports.map((item) => <article key={item.id} className="flex items-start gap-3 rounded-xl border border-funktion-line p-4"><FileText className="h-5 w-5 shrink-0 text-funktion-blue" /><div className="min-w-0"><h4 className="break-words font-semibold">{item.document_type} · v{item.version_number}</h4><p className="mt-1 text-sm text-black/65">{item.period_start ?? "Ikke angivet"} – {item.period_end ?? "Ikke angivet"}</p><p className="mt-1 break-words text-xs text-black/65">{item.file_name} · {new Date(item.created_at).toLocaleDateString("da-DK", { timeZone: "Europe/Copenhagen" })}</p></div></article>) : <p className="text-sm text-black/65">Du har endnu ikke oprettet en rapport.</p>}</section>
    </> : <p className="rounded-xl border border-funktion-line p-4">Din borgerprofil er ikke tilgængelig. <Link href="/dashboard/borger" className="underline">Gå til mit overblik</Link>.</p>}
  </div></AppShell>;
}
