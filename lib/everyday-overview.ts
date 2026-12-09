import type { DiaryEntry } from "@/types/database";

export const dailyTimes = ["Ved opvågning", "Da jeg stod op", "I løbet af dagen", "Ved sengetid"] as const;

export function recordedScale(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 10 ? value : null;
}

export function meanScale(values: readonly (number | null)[]): number | null {
  const valid = values.filter((value): value is number => value !== null);
  return valid.length ? Math.round(valid.reduce((sum, value) => sum + value, 0) / valid.length * 10) / 10 : null;
}

function textValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null;
}

export function everydayDiary(entry: DiaryEntry) {
  const v = entry as unknown as Record<string, unknown>;
  const fatigue = [v.fatigue_waking ?? v.fatigue_wakeup, v.fatigue_getting_up, v.fatigue_daytime, v.fatigue_bedtime].map(recordedScale);
  const mental = [v.mental_waking ?? v.mental_wakeup, v.mental_getting_up, v.mental_daytime, v.mental_bedtime].map(recordedScale);
  const careNames = ["Børste tænder", "Børste hår", "Kropsbad", "Hårvask", "Make-up", "Påklædning"];
  const careFields = ["hygiene_brushed_teeth", "hygiene_brushed_hair", "hygiene_body_wash", "hygiene_hair_wash", "hygiene_makeup", "hygiene_dressing"];
  const care = Array.isArray(v.personal_care)
    ? v.personal_care.filter((item): item is string => typeof item === "string" && item.trim() !== "")
    : careNames.filter((_, index) => v[careFields[index]] === true);
  const practice = v.had_practice_day ?? v.was_practice_day;
  return {
    id: entry.id,
    date: entry.entry_date,
    draft: entry.status === "draft",
    practice: typeof practice === "boolean" ? practice : null,
    absence: v.absence === true,
    fatigue,
    mental,
    pain: recordedScale(v.pain_level_daytime ?? v.pain_level),
    care,
    sleep: textValue(v.sleep_description ?? v.sleep),
    backToBed: typeof v.went_back_to_bed === "boolean" ? v.went_back_to_bed : null,
    notes: [
      { label: "Min dag derhjemme", text: textValue(v.home_day_description ?? v.home_day) },
      { label: "Planlagte opgaver", text: textValue(v.planned_home_tasks ?? v.home_planned_tasks) },
      { label: "Udførte opgaver", text: textValue(v.completed_home_tasks ?? v.home_completed_tasks) },
      { label: "Det gik godt", text: textValue(v.what_went_well ?? v.went_well_home) },
      { label: "Psykiske udfordringer", text: textValue(v.psychological_challenges ?? v.mentally_challenging) },
      { label: "Håndtering", text: textValue(v.challenge_handling ?? v.coping) },
      { label: "Smertebegrænsninger", text: textValue(v.pain_limitations) },
      { label: "Med til i morgen", text: textValue(v.take_to_tomorrow ?? v.tomorrow_takeaway) },
      { label: "Øvrige bemærkninger", text: textValue(v.other_important_comments ?? v.important_comments) }
    ].filter((item) => item.text !== null)
  };
}

export type EverydayDiary = ReturnType<typeof everydayDiary>;

export function everydaySummary(days: EverydayDiary[]) {
  const fatigue = days.map((day) => meanScale(day.fatigue));
  const mental = days.map((day) => meanScale(day.mental));
  const pain = days.map((day) => day.pain);
  return {
    fatigue: meanScale(fatigue),
    mental: meanScale(mental),
    pain: meanScale(pain),
    fatigueDays: fatigue.filter((value) => value !== null).length,
    mentalDays: mental.filter((value) => value !== null).length,
    painDays: pain.filter((value) => value !== null).length,
    sleepDays: days.filter((day) => day.sleep !== null).length,
    drafts: days.filter((day) => day.draft).length
  };
}
