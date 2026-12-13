import test from "node:test";
import assert from "node:assert/strict";
import { recordedScale, meanScale, everydayDiary, everydaySummary } from "../lib/everyday-overview.ts";

test("scale distinguishes zero from absent or invalid values", () => {
  assert.equal(recordedScale(0), 0);
  assert.equal(recordedScale(null), null);
  assert.equal(recordedScale(11), null);
  assert.equal(recordedScale(NaN), null);
  assert.equal(recordedScale(""), null);
  assert.equal(meanScale([0, null, 10]), 5);
  assert.equal(meanScale([null, null]), null);
});

test("normalizes existing diary fields and their legacy aliases", () => {
  const day = everydayDiary({ id: "synthetic", entry_date: "2026-12-07", fatigue_waking: 8, fatigue_wakeup: 2, mental_wakeup: 4, pain_level: 0, sleep_description: "Fiktiv søvn", hygiene_dressing: true, had_practice_day: false, was_practice_day: true, home_day_description: "Fiktiv dag", status: "draft" });
  assert.deepEqual(day.fatigue, [8, null, null, null]);
  assert.deepEqual(day.mental, [4, null, null, null]);
  assert.equal(day.pain, 0);
  assert.equal(day.sleep, "Fiktiv søvn");
  assert.deepEqual(day.care, ["Påklædning"]);
  assert.equal(day.practice, false);
  assert.equal(day.draft, true);
  assert.equal(day.notes[0].text, "Fiktiv dag");
});

test("missing records are not treated as absence, completed care or zero", () => {
  const day = everydayDiary({});
  assert.equal(day.practice, null);
  assert.equal(day.backToBed, null);
  assert.equal(day.sleep, null);
  assert.deepEqual(day.care, []);
  assert.equal(everydaySummary([day]).fatigue, null);
  assert.equal(everydaySummary([day]).fatigueDays, 0);
});

test("each recorded day has equal weight regardless of number of time slots", () => {
  const one = everydayDiary({ fatigue_waking: 10, pain_level_daytime: 0 });
  const two = everydayDiary({ fatigue_waking: 2, fatigue_getting_up: 2, fatigue_daytime: 2, fatigue_bedtime: 2 });
  const three = everydayDiary({ status: "draft" });
  const stats = everydaySummary([one, two, three]);
  assert.equal(stats.fatigue, 6);
  assert.equal(stats.fatigueDays, 2);
  assert.equal(stats.pain, 0);
  assert.equal(stats.painDays, 1);
  assert.equal(stats.drafts, 1);
});
