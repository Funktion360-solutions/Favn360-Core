import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCitizenByUserId } from "@/lib/citizens";
import { createClient } from "@/lib/supabase/server";
import { ownedDocumentPath } from "@/lib/document-center";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const notFound = () => NextResponse.json({ error: "Dokumentet er ikke tilgængeligt." }, { status: 404, headers });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "citizen") return NextResponse.json({ error: "Log ind som borger." }, { status: 403, headers });
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return notFound();
  const { citizen } = await getCitizenByUserId(user.id);
  if (!citizen) return notFound();
  const supabase = await createClient();
  const { data: document, error } = await supabase.from("documents").select("file_path,file_name,mime_type").eq("id", id).eq("citizen_id", citizen.id).maybeSingle();
  if (error || !document || !ownedDocumentPath(document.file_path, citizen.id)) return notFound();
  const { data: file, error: downloadError } = await supabase.storage.from(process.env.DOCUMENT_BUCKET_NAME ?? "favn360-documents").download(document.file_path);
  if (downloadError || !file) return notFound();
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Dokumentet overskrider størrelsesgrænsen." }, { status: 413, headers });
  const filename = String(document.file_name ?? "dokument").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "dokument";
  return new NextResponse(file, { headers: { ...headers, "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${filename}"` } });
}
