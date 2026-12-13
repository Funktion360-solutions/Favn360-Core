import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { AppShell } from "@/components/AppShell";
import { Section } from "@/components/Section";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCitizenByUserId } from "@/lib/citizens";

const requestSchema = z.object({
  representativeId: z.string().uuid(),
  message: z.string().trim().max(2_000)
});

async function createRepresentativeRequest(
  representativeId: string,
  formData: FormData
) {
  "use server";

  const user = await requireUser("borger");

  const supabase = await createClient();

  const { citizen } = await getCitizenByUserId(user.id);

  if (!citizen) redirect("/min-partsrepraesentant?error=profile");

  const parsed = requestSchema.safeParse({
    representativeId,
    message: String(formData.get("message") ?? "")
  });

  if (!parsed.success) redirect("/min-partsrepraesentant?error=invalid");

  const { data: representative } = await supabase
    .from("representative_profiles")
    .select("id")
    .eq("id", parsed.data.representativeId)
    .eq("approved_by_admin", true)
    .eq("public_profile", true)
    .eq("accepts_new_clients", true)
    .eq("suspended", false)
    .maybeSingle();

  if (!representative) redirect("/min-partsrepraesentant?error=unavailable");

  const [active, pending] = await Promise.all([
    supabase.from("citizen_representative_links").select("id").eq("citizen_id", citizen.id).eq("status", "active").limit(1),
    supabase.from("representative_requests").select("id").eq("citizen_id", citizen.id).eq("representative_id", representative.id).eq("status", "pending").limit(1)
  ]);
  if (active.error || pending.error) redirect("/min-partsrepraesentant?error=read");
  if (active.data?.length) redirect("/min-partsrepraesentant?error=active");
  if (pending.data?.length) redirect("/min-partsrepraesentant?error=pending");

  const { error } = await supabase
    .from("representative_requests")
    .insert({
      citizen_id: citizen.id,
      representative_id: representative.id,
      message: parsed.data.message,
      status: "pending"
    });

  if (error) {
    console.error("[favn360] Representative request could not be created.", { code: error.code });
    redirect("/min-partsrepraesentant?error=send");
  }

  revalidatePath("/dashboard/partsrepraesentant");

  revalidatePath("/min-partsrepraesentant");
  redirect("/min-partsrepraesentant?sent=1");
}

export default async function RepresentativeRequestPage({

  params

}: {

  params: Promise<{ id: string }>;

}) {

  const { id } = await params;

  const user = await requireUser("borger");

  const supabase = await createClient();

  const { data: representative, error } = await supabase
    .from("representative_profiles")
    .select("*")
    .eq("id", id)
    .eq("approved_by_admin", true)
    .eq("public_profile", true)
    .eq("accepts_new_clients", true)
    .eq("suspended", false)
    .single();

  if (error || !representative) {
    notFound();
  }

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-funktion-blue">
            Anmod om tilknytning
          </h1>

          <p className="mt-2 leading-7 text-black/70">
            Send en anmodning om tilknytning. Hvis den accepteres, kan partsrepræsentanten få adgang til dine oplysninger efter systemets adgangspolitikker. En tilknytning er ikke i sig selv en fuldmagt.
          </p>
        </div>

        <Section title={representative.display_name}>
          <div className="grid gap-3">
            <p className="text-black/70">
              {[representative.city, representative.area]
                .filter(Boolean)
                .join(" · ")}
            </p>

            {representative.profile_text ? (
              <p className="leading-7 text-black/80">
                {representative.profile_text}
              </p>
            ) : null}
          </div>
        </Section>

        <Section title="Din besked">
          <form
            action={createRepresentativeRequest.bind(null, representative.id)}
            className="grid gap-5"
          >
            <div className="grid gap-2">
              <label className="text-sm font-medium">
                Besked til partsrepræsentanten
              </label>

              <textarea
                name="message"
                rows={8}
                maxLength={2000}
                aria-label="Besked til partsrepræsentanten"
                placeholder="Beskriv kort, hvad du ønsker hjælp til. Undlad CPR-nummer og følsomme oplysninger."
                className="rounded border border-funktion-line px-4 py-3"
              />
            </div>

            <button
              type="submit"
              className="rounded bg-funktion-blue px-5 py-3 font-semibold text-white"
            >
              Send anmodning
            </button>
          </form>
        </Section>
      </div>
    </AppShell>
  );
}
