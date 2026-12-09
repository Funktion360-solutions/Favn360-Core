import test from "node:test";
import assert from "node:assert/strict";
import { filterDocuments, ownedDocumentPath, documentSize } from "../lib/document-center.ts";

const documents = [
  { id: "1", category: "laege", title: "Lægeerklæring", file_name: "test.pdf" },
  { id: "2", category: "praktik", title: null, file_name: "Praktikaftale.pdf" }
];
test("searches titles, categories and filenames without case sensitivity", () => {
  assert.deepEqual(filterDocuments(documents, "", " LÆGE ").map(d => d.id), ["1"]);
  assert.deepEqual(filterDocuments(documents, "praktik", "aftale").map(d => d.id), ["2"]);
  assert.deepEqual(filterDocuments(documents, "laege", "aftale"), []);
});
test("document paths are scoped to one citizen and reject traversal", () => {
  assert.equal(ownedDocumentPath("owner/file.pdf", "owner"), true);
  for (const path of ["other/file.pdf","owner-other/file.pdf","owner/../file.pdf","owner/..","owner/%2e%2e","owner/a/b.pdf","owner/"]) assert.equal(ownedDocumentPath(path, "owner"), false);
});
test("unknown sizes are not reported as zero", () => {
  assert.equal(documentSize(null), "Ukendt størrelse");
  assert.equal(documentSize(1024), "1 KB");
  assert.equal(documentSize(1048576), "1 MB");
});
