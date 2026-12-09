"use client";

import { useState } from "react";
import { Download, FileText, Search } from "lucide-react";
import { categoryLabel, documentCategories, documentSize, filterDocuments, type CitizenDocument } from "@/lib/document-center";

export function DocumentLibrary({ documents, userId }: { documents: CitizenDocument[]; userId: string }) {
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const visible = filterDocuments(documents, category, search);
  return <section className="grid gap-4">
    <div className="grid gap-3 sm:grid-cols-3">
      <button type="button" onClick={() => setCategory("")} aria-pressed={!category} className={`focus-ring rounded-xl border p-4 text-left ${!category ? "border-funktion-blue bg-funktion-pale" : "border-funktion-line bg-white"}`}><p className="font-semibold text-funktion-blue">Alle dokumenter</p><p className="mt-1 text-sm">{documents.length} filer</p></button>
      {documentCategories.map((item) => <button key={item.value} type="button" onClick={() => setCategory(item.value)} aria-pressed={category === item.value} className={`focus-ring rounded-xl border p-4 text-left ${category === item.value ? "border-funktion-blue bg-funktion-pale" : "border-funktion-line bg-white"}`}><p className="font-semibold text-funktion-blue">{item.label}</p><p className="mt-1 text-sm">{documents.filter((document) => document.category === item.value).length} filer</p></button>)}
    </div>
    <label className="grid gap-2 text-sm font-medium"><span className="flex items-center gap-2"><Search className="h-4 w-4" /> Søg i mine dokumenter</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Titel eller filnavn" className="focus-ring rounded-xl border border-funktion-line bg-white px-4 py-3" /></label>
    <p aria-live="polite" className="text-sm text-black/65">{visible.length} dokumenter vises</p>
    {visible.length ? visible.map((document) => <article key={document.id} className="grid gap-3 rounded-xl border border-funktion-line bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div className="flex min-w-0 items-start gap-3"><FileText aria-hidden="true" className="h-6 w-6 shrink-0 text-funktion-blue" /><div className="min-w-0"><h3 className="break-words font-semibold text-funktion-blue">{document.title || document.file_name}</h3><p className="mt-1 break-words text-xs text-black/65">{categoryLabel(document.category)} · {documentSize(document.file_size)} · {new Date(document.created_at).toLocaleDateString("da-DK", { timeZone: "Europe/Copenhagen" })}</p><p className="mt-1 break-words text-xs text-black/65">{document.file_name} · {document.uploaded_by === userId ? "Uploadet af mig" : "Uploadet af en anden bruger"}</p></div></div><a href={`/api/documents/${encodeURIComponent(document.id)}/download`} className="focus-ring inline-flex items-center gap-2 rounded-lg border border-funktion-line px-4 py-3 text-sm font-semibold text-funktion-blue"><Download className="h-4 w-4" /> Download</a></article>) : <p className="rounded-xl border border-funktion-line p-5 text-sm text-black/70">{documents.length ? "Ingen dokumenter matcher din søgning." : "Du har endnu ingen dokumenter i biblioteket."}</p>}
  </section>;
}
