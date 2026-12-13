import test from "node:test";
import assert from "node:assert/strict";
import { addPracticeDays, practiceWeekStart, validPracticeDate, practiceDuration, practiceDiary } from "../lib/practice-overview.ts";

test("weeks begin on Monday, including across year and DST boundaries", () => {
  assert.equal(practiceWeekStart("2026-12-09"), "2026-12-07");
  assert.equal(practiceWeekStart("2027-01-03"), "2026-12-28");
  assert.equal(addPracticeDays("2026-03-28", 2), "2026-03-30");
  assert.equal(addPracticeDays("2026-12-31", 1), "2027-01-01");
});
test("date validation rejects invalid dates", () => {
  assert.equal(validPracticeDate("2026-02-29"), false);
  assert.equal(validPracticeDate("2028-02-29"), true);
  assert.equal(validPracticeDate("not-a-date"), false);
});
test("missing time is not treated as zero", () => {
  assert.equal(practiceDuration(null), "Ikke registreret");
  assert.equal(practiceDuration(0), "0 t. 0 min.");
  assert.equal(practiceDuration(150), "2 t. 30 min.");
  assert.equal(practiceDiary({ had_practice_day: true, calculated_work_minutes: null }).minutes, null);
});
test("normalizes legacy and current diary fields", () => {
  assert.deepEqual(practiceDiary({ had_practice_day: true, calculated_work_minutes: 150, break_total_minutes: 30, status: "draft" }), { practice: true, absence: false, minutes: 150, breaks: 30, draft: true });
  assert.equal(practiceDiary({ was_practice_day: true, total_work_minutes: 120, break_length: "20" }).breaks, 20);
  assert.equal(practiceDiary({ had_practice_day: false, was_practice_day: true, total_work_minutes: 120 }).practice, false);
});
test("absence, invalid and excessive pause durations remain distinguishable", () => {
  assert.equal(practiceDiary({ had_practice_day: true, absence: true, calculated_work_minutes: 150 }).minutes, null);
  assert.equal(practiceDiary({ had_practice_day: true, calculated_work_minutes: 60, break_total_minutes: 90 }).breaks, null);
  assert.equal(practiceDiary({ had_practice_day: true, calculated_work_minutes: -10 }).minutes, null);
  assert.equal(practiceDiary({ had_practice_day: true, calculated_work_minutes: 60, break_total_minutes: 0 }).breaks, 0);
});
