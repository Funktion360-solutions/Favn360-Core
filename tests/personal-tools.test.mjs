import test from "node:test";
import assert from "node:assert/strict";
import { goalPayload, contactPayload } from "../lib/personal-tools.ts";

test("goal creation preserves existing categories and allows custom text", () => {
  assert.deepEqual(goalPayload("Mere energi", ""), { goal_type: "Mere energi", custom_goal: null, active: true });
  assert.deepEqual(goalPayload("custom", "  Læse en bog  "), { goal_type: "custom", custom_goal: "Læse en bog", active: true });
  assert.equal(goalPayload("custom", " "), null);
  assert.equal(goalPayload("unknown", ""), null);
  assert.equal(goalPayload("custom", "x".repeat(301)), null);
});

test("contact creation normalizes optional fields without inventing values", () => {
  assert.deepEqual(contactPayload({ contact_type: "Mentor", name: " Testperson ", phone: "", email: "", notes: "" }), { contact_type: "Mentor", name: "Testperson", phone: null, email: null, notes: null });
});

test("contacts reject unknown categories, invalid emails and absent names", () => {
  const valid = { contact_type: "Mentor", name: "Testperson", phone: "", email: "test@example.com", notes: "" };
  assert.ok(contactPayload(valid));
  assert.equal(contactPayload({ ...valid, contact_type: "unknown" }), null);
  assert.equal(contactPayload({ ...valid, name: " " }), null);
  assert.equal(contactPayload({ ...valid, email: "invalid" }), null);
  assert.equal(contactPayload({ ...valid, notes: "x".repeat(4001) }), null);
});
