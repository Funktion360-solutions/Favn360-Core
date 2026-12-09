export const documentCategories = [
  { value: "laege", label: "Lægedokumenter" },
  { value: "jobcenter", label: "Jobcenter" },
  { value: "praktik", label: "Praktik" },
  { value: "moede", label: "Møder" },
  { value: "afgoerelse", label: "Afgørelser" },
  { value: "andet", label: "Andet" }
] as const;

export type CitizenDocument = {
  id: string;
  citizen_id: string;
  uploaded_by: string | null;
  title: string | null;
  category: string;
  file_name: string;
  mime_type: string | null;
  file_size: number | null;
  created_at: string;
};

export function categoryLabel(category: string) {
  return documentCategories.find((item) => item.value === category)?.label ?? category;
}

export function documentSize(bytes: number | null) {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) return "Ukendt størrelse";
  return bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toLocaleString("da-DK", { maximumFractionDigits: 1 }) + " MB" : Math.ceil(bytes / 1024) + " KB";
}

export function filterDocuments(documents: CitizenDocument[], category: string, search: string) {
  const needle = search.trim().toLocaleLowerCase("da-DK");
  return documents.filter((document) => (!category || document.category === category) && (!needle || [document.title, document.file_name, categoryLabel(document.category)].some((value) => value?.toLocaleLowerCase("da-DK").includes(needle))));
}

export function ownedDocumentPath(path: unknown, citizenId: string): path is string {
  return typeof path === "string" && path.startsWith(citizenId + "/") && path.split("/").length === 2 && path.split("/")[1].length > 0 && !path.includes("\\") && !path.includes("%") && !path.split("/").some((part) => part === "." || part === "..");
}
