"use client";

import { startTransition, useActionState } from "react";
import Link from "next/link";
import { copenhagenDateKey } from "@/app/kalender/time";
import { Save } from "lucide-react";
import {
  CheckboxGroup,
  InputField,
  NumberField,
  RadioGroup,
  TextAreaField,
  TimeField
} from "@/components/FormControls";
import { Section } from "@/components/Section";
import { saveDiaryEntry, type SaveDiaryState } from "./actions";
import type { DiaryEntry } from "@/types/database";

const careOptions = ["Børste tænder", "Børste hår", "Kropsbad", "Hårvask", "Make-up", "Påklædning"];
const initialState: SaveDiaryState = { ok: false, message: null };

type DiaryFormProps = {
  entry?: DiaryEntry;
};

function entryValue(entry: DiaryEntry | undefined, ...keys: string[]) {
  if (!entry) {
    return null;
  }

  const dbEntry = entry as DiaryEntry & Record<string, any>;
  for (const key of keys) {
    const value = dbEntry[key];
    if (value !== undefined && value !== null) {
      return value;
    }
  }

  return null;
}

function boolValue(entry: DiaryEntry | undefined, ...keys: string[]) {
  return entryValue(entry, ...keys) ? "true" : "false";
}

function personalCareValues(entry: DiaryEntry | undefined) {
  const personalCare = entryValue(entry, "personal_care");
  if (Array.isArray(personalCare)) {
    return personalCare;
  }

  const dbEntry = (entry ?? {}) as DiaryEntry & Record<string, any>;
  return [
    dbEntry.hygiene_brushed_teeth ? "Børste tænder" : null,
    dbEntry.hygiene_brushed_hair ? "Børste hår" : null,
    dbEntry.hygiene_body_wash ? "Kropsbad" : null,
    dbEntry.hygiene_hair_wash ? "Hårvask" : null,
    dbEntry.hygiene_makeup ? "Make-up" : null,
    dbEntry.hygiene_dressing ? "Påklædning" : null
  ].filter(Boolean) as string[];
}

export function DiaryForm({ entry }: DiaryFormProps) {
  const [state, formAction, isPending] = useActionState(saveDiaryEntry, initialState);
  const today = copenhagenDateKey(new Date());

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (isPending || state.ok) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="grid gap-6"
    >
      {entry ? <input type="hidden" name="diary_entry_id" value={entry.id} /> : null}
      <Section title="Registrering" description="Du kan gemme én registrering pr. dato. Du behøver ikke udfylde alle felter. Dagens registrering kan redigeres indtil midnat.">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="grid gap-2">
            <span className="font-medium">Dato</span>
            <input type="date" name="entry_date" defaultValue={entry?.entry_date ?? today} max={today} readOnly={Boolean(entry)} required className="focus-ring rounded-lg border border-funktion-line bg-white px-4 py-3" />
          </label>
          <label className="grid gap-2">
            <span className="font-medium">Status</span>
            <select name="status" defaultValue={entry?.status ?? "draft"} className="focus-ring rounded border border-funktion-line px-4 py-3">
              <option value="draft">Kladde</option>
              <option value="completed">Færdig</option>
            </select>
          </label>
          <div className="rounded border border-funktion-line bg-funktion-pale px-4 py-3 text-sm leading-6">
            Vælg kladde, hvis du vil gemme nu og fortsætte senere i dag. Ugemte ændringer gemmes ikke på enheden.
          </div>
        </div>
      </Section>

      <details open className="rounded-xl border border-funktion-line bg-white">
        <summary className="focus-ring cursor-pointer px-5 py-4 text-lg font-semibold text-funktion-blue">1. Min dag derhjemme</summary>
        <div className="px-2 pb-2">
        <Section title="Hverdagen og mit overskud">
        <TextAreaField label="Hvordan er det gået derhjemme?" name="home_day" defaultValue={entryValue(entry, "home_day", "home_day_description")} />
        <TextAreaField label="Hvordan var din nattesøvn? Evt. årsag til forstyrret nattesøvn." name="sleep" defaultValue={entryValue(entry, "sleep", "sleep_description")} />
        <RadioGroup legend="Gik du i seng igen efter at stå op?" name="went_back_to_bed" defaultValue={boolValue(entry, "went_back_to_bed")} />
        <div className="grid gap-4 md:grid-cols-4">
          <NumberField label="Træthed ved opvågning" name="fatigue_wakeup" defaultValue={entryValue(entry, "fatigue_wakeup", "fatigue_waking")} />
          <NumberField label="Træthed da jeg stod op" name="fatigue_getting_up" defaultValue={entryValue(entry, "fatigue_getting_up")} />
          <NumberField label="Træthed i løbet af dagen" name="fatigue_daytime" defaultValue={entryValue(entry, "fatigue_daytime")} />
          <NumberField label="Træthed ved sengetid" name="fatigue_bedtime" defaultValue={entryValue(entry, "fatigue_bedtime")} />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <NumberField label="Mentalt niveau/angst ved opvågning" name="mental_wakeup" defaultValue={entryValue(entry, "mental_wakeup", "mental_waking")} />
          <NumberField label="Mentalt niveau/angst da jeg stod op" name="mental_getting_up" defaultValue={entryValue(entry, "mental_getting_up")} />
          <NumberField label="Mentalt niveau/angst i løbet af dagen" name="mental_daytime" defaultValue={entryValue(entry, "mental_daytime")} />
          <NumberField label="Mentalt niveau/angst ved sengetid" name="mental_bedtime" defaultValue={entryValue(entry, "mental_bedtime")} />
        </div>
        <NumberField label="Smerteniveau i løbet af dagen" name="pain_level" defaultValue={entryValue(entry, "pain_level", "pain_level_daytime")} />
        <TextAreaField label="Smertebegrænsninger" name="pain_limitations" defaultValue={entryValue(entry, "pain_limitations")} />
        <TextAreaField label="Hvilke opgaver var på programmet derhjemme?" name="home_planned_tasks" defaultValue={entryValue(entry, "home_planned_tasks", "planned_home_tasks")} />
        <TextAreaField label="Hvilke opgaver blev udført?" name="home_completed_tasks" defaultValue={entryValue(entry, "home_completed_tasks", "completed_home_tasks")} />
        <TextAreaField label="Hvad gik godt i dag?" name="went_well_home" defaultValue={entryValue(entry, "went_well_home", "what_went_well")} />
        <TextAreaField label="Hvad var udfordrende psykisk?" name="mentally_challenging" defaultValue={entryValue(entry, "mentally_challenging", "psychological_challenges")} />
        <TextAreaField label="Hvordan håndterede du udfordringerne?" name="coping" defaultValue={entryValue(entry, "coping", "challenge_handling")} />
        <TextAreaField label="Hvad vil du tage med i morgen?" name="tomorrow_takeaway" defaultValue={entryValue(entry, "tomorrow_takeaway", "take_to_tomorrow")} />
        <CheckboxGroup legend="Personlig pleje" name="personal_care" options={careOptions} selected={personalCareValues(entry)} />
        <TextAreaField label="Andre vigtige kommentarer eller oplysninger" name="important_comments" defaultValue={entryValue(entry, "important_comments", "other_important_comments")} />
      </Section>

      </div>
      </details>
      <details open className="rounded-xl border border-funktion-line bg-white">
        <summary className="focus-ring cursor-pointer px-5 py-4 text-lg font-semibold text-funktion-blue">2. Min praktik eller arbejdsdag</summary>
        <div className="px-2 pb-2">
        <Section title="Fremmøde, opgaver og pauser">
        <RadioGroup legend="Har der været praktikdag i dag?" name="was_practice_day" defaultValue={boolValue(entry, "was_practice_day", "had_practice_day")} />
        <div className="grid gap-4 md:grid-cols-3">
          <TimeField label="Faktisk mødetid" name="actual_start_time" defaultValue={entryValue(entry, "actual_start_time")} />
          <TimeField label="Faktisk sluttid" name="actual_end_time" defaultValue={entryValue(entry, "actual_end_time")} />
          <RadioGroup legend="Fravær" name="absence" defaultValue={boolValue(entry, "absence")} />
        </div>
        <TextAreaField label="Fraværsårsag" name="absence_reason" defaultValue={entryValue(entry, "absence_reason")} />
        <TextAreaField label="Hvilke arbejdsopgaver har du udført?" name="work_notes" defaultValue={entryValue(entry, "work_notes")} />
        <TextAreaField label="Hvilke opgaver måtte du springe over eller stoppe?" name="skipped_or_stopped_tasks" defaultValue={entryValue(entry, "skipped_or_stopped_tasks")} />
        <TextAreaField label="Hvilke opgaver følte du dig presset i?" name="pressured_tasks" defaultValue={entryValue(entry, "pressured_tasks")} />
        <TextAreaField label="Hvilke opgaver følte du dig begrænset i?" name="limited_tasks" defaultValue={entryValue(entry, "limited_tasks")} />
        <TextAreaField label="Hvad er gået godt?" name="went_well_work" defaultValue={entryValue(entry, "went_well_work", "work_went_well")} />
        <TextAreaField label="Hvad har været svært?" name="difficult_work" defaultValue={entryValue(entry, "difficult_work", "work_difficulties")} />
        <InputField label="Har mængden af arbejdsopgaver været passende?" name="workload_fit" defaultValue={entryValue(entry, "workload_fit", "workload_suitable")} />
        <div className="grid gap-4 md:grid-cols-3">
          <label className="grid gap-2"><span className="font-medium">Antal pauser</span><input type="number" min={0} step={1} name="break_count" defaultValue={entryValue(entry, "break_count") ?? ""} className="focus-ring rounded-lg border border-funktion-line bg-white px-4 py-3" /></label>
          <label className="grid gap-2"><span className="font-medium">Samlet pausetid (minutter)</span><input type="number" min={0} max={1440} step={1} name="break_length" defaultValue={entryValue(entry, "break_length", "break_total_minutes") ?? ""} className="focus-ring rounded-lg border border-funktion-line bg-white px-4 py-3" /></label>
          <NumberField label="Belastning/pres 1-10" name="work_pressure" defaultValue={entryValue(entry, "work_pressure", "pressure_level")} />
        </div>
        <TextAreaField label="Beskrivelse af pauser" name="break_description" defaultValue={entryValue(entry, "break_description")} />
        <TextAreaField label="Hvordan er det gået i forhold til kollegaer og samarbejde?" name="collaboration" defaultValue={entryValue(entry, "collaboration", "colleague_cooperation")} />
        <NumberField label="Funktionsniveau 1-10" name="function_level" defaultValue={entryValue(entry, "function_level", "functional_level")} />
      </Section>

        </div>
      </details>

      <div className="sticky bottom-0 flex flex-col gap-3 border-t border-funktion-line bg-white py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-2">
          <p className="text-sm text-black/70">Dine oplysninger gemmes, når du trykker Gem dagbog.</p>
          {state.message ? (
            <p
              role={state.ok ? "status" : "alert"}
              className={`rounded border px-4 py-3 text-sm ${
                state.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {state.message}
            </p>
          ) : null}
        </div>
        <button
          type="submit"
          disabled={isPending || state.ok}
          className="focus-ring inline-flex items-center justify-center gap-2 rounded bg-funktion-blue px-6 py-3 font-semibold text-white disabled:opacity-60"
        >
          <Save className="h-5 w-5" />
          {isPending ? "Gemmer..." : state.ok ? "Gemt" : "Gem dagbog"}
        </button>
        {state.ok ? <Link href="/dagbog" className="focus-ring rounded-lg border border-funktion-line px-5 py-3 font-semibold text-funktion-blue">Tilbage til min dagbog</Link> : null}
      </div>
    </form>
  );
}
