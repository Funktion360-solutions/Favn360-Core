import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { ContactRound } from "lucide-react";
import { ContactForm, RemovePersonalItem } from "@/components/PersonalToolsForms";

type Contact = { id: string; contact_type: string; name: string | null; phone: string | null; email: string | null; notes: string | null };
export default async function ContactsPage() {
  const user = await requireUser("citizen");
  const { citizen, warning } = hasSupabaseEnv() ? await getCitizenByUserId(user.id) : { citizen: null, warning: "Databasen er ikke tilgængelig." };
  let contacts: Contact[] = [];
  let readError = false;
  if (citizen) {
    const supabase = await createClient();
    const result = await supabase.from("citizen_contacts").select("id,contact_type,name,phone,email,notes").eq("citizen_id", citizen.id).order("created_at", { ascending: false });
    readError = Boolean(result.error);
    contacts = (result.data ?? []) as Contact[];
  }
  const categories = [...new Set(contacts.map(contact=>contact.contact_type))];
  return <AppShell user={user}><div className="mx-auto grid max-w-5xl gap-6">
    <header className="rounded-2xl bg-funktion-blue p-6 text-white sm:p-8"><ContactRound className="mb-4 h-8 w-8" /><h1 className="text-3xl font-semibold">Mine kontakter</h1><p className="mt-3 max-w-xl leading-7 text-white/90">Saml dine kontaktpersoner, telefonnumre og praktiske oplysninger ét sted.</p>{citizen ? <a href="#ny" className="focus-ring mt-5 inline-flex rounded-xl bg-white px-4 py-3 font-semibold text-funktion-blue">Tilføj kontakt</a> : null}</header>
    {warning || readError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{warning ?? "Dine kontakter kunne ikke hentes."}</p> : null}
    {citizen && !readError ? <><p className="text-sm text-black/65">{contacts.length} registrerede kontakter</p>{categories.map(category=><section key={category} className="grid gap-3"><h2 className="text-xl font-semibold text-funktion-blue">{category || "Uden kategori"}</h2><div className="grid gap-3 sm:grid-cols-2">{contacts.filter(contact=>contact.contact_type===category).map(contact=><article key={contact.id} className="grid gap-3 rounded-xl border border-funktion-line p-5"><h3 className="break-words font-semibold text-funktion-blue">{contact.name || "Navn ikke angivet"}</h3><dl className="grid gap-2 text-sm"><div><dt className="text-black/65">Telefon</dt><dd className="break-words">{contact.phone || "Ikke angivet"}</dd></div><div><dt className="text-black/65">E-mail</dt><dd className="break-all">{contact.email || "Ikke angivet"}</dd></div>{contact.notes ? <div><dt className="text-black/65">Mine noter</dt><dd className="whitespace-pre-wrap break-words">{contact.notes}</dd></div>:null}</dl><RemovePersonalItem id={contact.id} type="contact" /></article>)}</div></section>)}{!contacts.length ? <p className="rounded-xl border border-funktion-line p-4">Ingen kontakter registreret endnu.</p>:null}
    <section id="ny" className="grid gap-4 rounded-2xl border border-funktion-line p-5"><h2 className="text-xl font-semibold text-funktion-blue">Ny kontakt</h2><ContactForm /><p className="text-xs leading-5 text-black/65">Gem kun nødvendige kontaktoplysninger. Favn360 sender ikke beskeder eller invitationer automatisk. Redigering kræver en senere databaseopdatering.</p></section></>:null}
  </div></AppShell>;
}
