"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { copenhagenDateKey } from "@/app/kalender/time";
import { calculateWorkMinutes } from "@/lib/practice-schedule";
import { Save } from "lucide-react";
import {
  CheckboxGroup,
  InputField,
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

function DiarySection({ id, number, title, description, children }: { id: string; number: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <details id={id} open className="group scroll-mt-4 rounded-2xl border border-funktion-line bg-white shadow-calm">
      <summary className="focus-ring flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-5 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-funktion-pale font-semibold text-funktion-blue">{number}</span>
        <span className="min-w-0 flex-1"><span className="block text-lg font-semibold text-funktion-blue">{title}</span><span className="mt-1 block text-sm leading-5 text-black/65">{description}</span></span>
        <span aria-hidden="true" className="text-xl text-funktion-blue transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="grid gap-5 border-t border-funktion-line px-4 py-5 sm:px-6">{children}</div>
    </details>
  );
}

function DiaryScale({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string | number | null }) {
  const [value, setValue] = useState(defaultValue === null || defaultValue === undefined ? "" : String(defaultValue));
  return (
    <div className="grid min-w-0 gap-3 rounded-xl border border-funktion-line bg-white p-4">
      <label className="grid gap-2">
        <span className="text-sm font-semibold text-black">{label}</span>
        <select name={name} value={value} onChange={(event) => setValue(event.target.value)} className="focus-ring min-h-12 w-full rounded-lg border border-funktion-line bg-white px-3 py-2 text-base">
          <option value="">Ikke registreret</option>
          {value !== "" && !Array.from({ length: 11 }, (_, i) => String(i)).includes(value) ? <option value={value}>{value} (tidligere værdi)</option> : null}
          {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i} / 10</option>)}
        </select>
      </label>
      <div aria-hidden="true" className="grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-2 rounded-full ${value !== "" && Number(value) > i ? "bg-funktion-blue" : "bg-funktion-pale"}`} />)}
      </div>
      <div className="flex justify-between text-xs text-black/60"><span>0</span><span>10</span></div>
    </div>
  );
}

function formatMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)} t. ${minutes % 60} min.`;
}

function AttendancePreview({ start, end, breaks }: { start: string; end: string; breaks: string }) {
  const total = calculateWorkMinutes(start, end);
  const pauseMinutes = breaks.trim() === "" ? null : Number(breaks);
  const validPauses = pauseMinutes !== null && Number.isInteger(pauseMinutes) && pauseMinutes >= 0 && total !== null && pauseMinutes <= total;
  return (
    <div aria-live="polite" className="grid gap-3 rounded-xl bg-funktion-pale p-4">
      <p className="text-sm font-semibold text-funktion-blue">Dit fremmøde</p>
      {start && end && total === null ? (
        <p className="text-sm text-red-800">Sluttiden må ikke være før mødetiden.</p>
      ) : total === null ? (
        <p className="text-sm text-black/70">Angiv møde- og sluttid for at beregne dit fremmøde.</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-white p-3"><p className="text-xs text-black/65">Fremmøde inkl. pauser</p><p className="mt-1 text-lg font-semibold text-funktion-blue">{formatMinutes(total)}</p></div>
            <div className="rounded-lg bg-white p-3"><p className="text-xs text-black/65">Registrerede pauser</p><p className="mt-1 text-lg font-semibold text-funktion-blue">{validPauses ? formatMinutes(pauseMinutes) : "Ikke beregnet"}</p></div>
            <div className="rounded-lg bg-white p-3"><p className="text-xs text-black/65">Tid ekskl. pauser</p><p className="mt-1 text-lg font-semibold text-funktion-blue">{validPauses ? formatMinutes(total - pauseMinutes) : "Ikke beregnet"}</p></div>
          </div>
          {pauseMinutes !== null && !validPauses ? <p className="text-sm text-red-800">Kontrollér pausetiden i afsnittet Opgaver, pauser og funktion.</p> : null}
          <p className="text-xs leading-5 text-black/65">Tiderne er beregnet ud fra dine registreringer. Tid ekskl. pauser er ikke et mål for effektiv arbejdstid eller arbejdsevne.</p>
        </>
      )}
    </div>
  );
}

export function DiaryForm({ entry }: DiaryFormProps) {
  const [state, formAction, isPending] = useActionState(saveDiaryEntry, initialState);
  const today = copenhagenDateKey(new Date());
  const [dirty, setDirty] = useState(false);
  const [attendance, setAttendance] = useState(() => ({
    start: String(entryValue(entry, "actual_start_time") ?? ""),
    end: String(entryValue(entry, "actual_end_time") ?? ""),
    breaks: String(entryValue(entry, "break_length", "break_total_minutes") ?? "")
  }));

  useEffect(() => {
    if (!dirty || state.ok) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, state.ok]);

  return (
    <form
      action={formAction}
      onChange={(event) => {
        setDirty(true);
        const data = new FormData(event.currentTarget);
        setAttendance({
          start: String(data.get("actual_start_time") ?? ""),
          end: String(data.get("actual_end_time") ?? ""),
          breaks: String(data.get("break_length") ?? "")
        });
      }}
      onInvalidCapture={(event) => {
        let section = (event.target as HTMLElement).closest("details");
        while (section) {
          section.open = true;
          section = section.parentElement?.closest("details") ?? null;
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (isPending || state.ok) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="grid gap-6"
    >
      <nav aria-label="Dagbogens afsnit" className="rounded-2xl border border-funktion-line bg-white p-4">
        <p className="mb-3 text-sm font-semibold text-funktion-blue">Gå direkte til et afsnit</p>
        <div className="flex flex-wrap gap-2">{[
          ["hverdagen", "Hverdag"], ["soevn", "Søvn"], ["velbefindende", "Velbefindende"], ["praktik", "Praktik"], ["opgaver", "Opgaver og pauser"], ["refleksion", "Refleksion"]
        ].map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => { const section = document.getElementById(id); if (section instanceof HTMLDetailsElement) section.open = true; }} className="focus-ring rounded-full bg-funktion-pale px-3 py-2 text-sm font-medium text-funktion-blue">{label}</a>)}</div>
      </nav>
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

      <DiarySection id="hverdagen" number="1" title="Min hverdag" description="Dine aktiviteter, personlig pleje og egne oplevelser.">
          <TextAreaField label="Hvordan er det gået derhjemme?" name="home_day" defaultValue={entryValue(entry, "home_day", "home_day_description")} />
          <TextAreaField label="Hvilke opgaver var på programmet derhjemme?" name="home_planned_tasks" defaultValue={entryValue(entry, "home_planned_tasks", "planned_home_tasks")} />
          <TextAreaField label="Hvilke opgaver blev udført?" name="home_completed_tasks" defaultValue={entryValue(entry, "home_completed_tasks", "completed_home_tasks")} />
          <TextAreaField label="Hvad gik godt i dag?" name="went_well_home" defaultValue={entryValue(entry, "went_well_home", "what_went_well")} />
          <CheckboxGroup legend="Personlig pleje" name="personal_care" options={careOptions} selected={personalCareValues(entry)} />
      </DiarySection>
      <DiarySection id="soevn" number="2" title="Søvn og træthed" description="Beskriv din nat og dit energiniveau gennem dagen.">
          <TextAreaField label="Hvordan var din nattesøvn? Evt. årsag til forstyrret nattesøvn." name="sleep" defaultValue={entryValue(entry, "sleep", "sleep_description")} />
          <RadioGroup legend="Gik du i seng igen efter at stå op?" name="went_back_to_bed" defaultValue={boolValue(entry, "went_back_to_bed")} />
          <div className="grid gap-3 sm:grid-cols-2"><DiaryScale label="Træthed ved opvågning" name="fatigue_wakeup" defaultValue={entryValue(entry, "fatigue_wakeup", "fatigue_waking")} />
          <DiaryScale label="Træthed da jeg stod op" name="fatigue_getting_up" defaultValue={entryValue(entry, "fatigue_getting_up")} />
          <DiaryScale label="Træthed i løbet af dagen" name="fatigue_daytime" defaultValue={entryValue(entry, "fatigue_daytime")} />
          <DiaryScale label="Træthed ved sengetid" name="fatigue_bedtime" defaultValue={entryValue(entry, "fatigue_bedtime")} /></div>
      </DiarySection>
      <DiarySection id="velbefindende" number="3" title="Mentalt niveau og smerter" description="Hvordan har du haft det i løbet af dagen?">
          <div className="grid gap-3 sm:grid-cols-2"><DiaryScale label="Mentalt niveau/angst ved opvågning" name="mental_wakeup" defaultValue={entryValue(entry, "mental_wakeup", "mental_waking")} />
          <DiaryScale label="Mentalt niveau/angst da jeg stod op" name="mental_getting_up" defaultValue={entryValue(entry, "mental_getting_up")} />
          <DiaryScale label="Mentalt niveau/angst i løbet af dagen" name="mental_daytime" defaultValue={entryValue(entry, "mental_daytime")} />
          <DiaryScale label="Mentalt niveau/angst ved sengetid" name="mental_bedtime" defaultValue={entryValue(entry, "mental_bedtime")} /></div>
          <DiaryScale label="Smerteniveau i løbet af dagen" name="pain_level" defaultValue={entryValue(entry, "pain_level", "pain_level_daytime")} />
          <TextAreaField label="Smertebegrænsninger" name="pain_limitations" defaultValue={entryValue(entry, "pain_limitations")} />
          <TextAreaField label="Hvad var udfordrende psykisk?" name="mentally_challenging" defaultValue={entryValue(entry, "mentally_challenging", "psychological_challenges")} />
          <TextAreaField label="Hvordan håndterede du udfordringerne?" name="coping" defaultValue={entryValue(entry, "coping", "challenge_handling")} />
      </DiarySection>
      <DiarySection id="praktik" number="4" title="Min praktik og fremmøde" description="Mødetider, fravær og arbejdsdag.">
          <RadioGroup legend="Har der været praktikdag i dag?" name="was_practice_day" defaultValue={boolValue(entry, "was_practice_day", "had_practice_day")} />
          <div className="grid gap-3 sm:grid-cols-2"><TimeField label="Faktisk mødetid" name="actual_start_time" defaultValue={entryValue(entry, "actual_start_time")} />
          <TimeField label="Faktisk sluttid" name="actual_end_time" defaultValue={entryValue(entry, "actual_end_time")} /></div>
          <AttendancePreview {...attendance} />
          <RadioGroup legend="Fravær" name="absence" defaultValue={boolValue(entry, "absence")} />
          <TextAreaField label="Fraværsårsag" name="absence_reason" defaultValue={entryValue(entry, "absence_reason")} />
          <TextAreaField label="Hvilke arbejdsopgaver har du udført?" name="work_notes" defaultValue={entryValue(entry, "work_notes")} />
      </DiarySection>
      <DiarySection id="opgaver" number="5" title="Opgaver, pauser og funktion" description="Beskriv belastning, pauser og det, der fungerede.">
          <TextAreaField label="Hvilke opgaver måtte du springe over eller stoppe?" name="skipped_or_stopped_tasks" defaultValue={entryValue(entry, "skipped_or_stopped_tasks")} />
          <TextAreaField label="Hvilke opgaver følte du dig presset i?" name="pressured_tasks" defaultValue={entryValue(entry, "pressured_tasks")} />
          <TextAreaField label="Hvilke opgaver følte du dig begrænset i?" name="limited_tasks" defaultValue={entryValue(entry, "limited_tasks")} />
          <TextAreaField label="Hvad er gået godt?" name="went_well_work" defaultValue={entryValue(entry, "went_well_work", "work_went_well")} />
          <TextAreaField label="Hvad har været svært?" name="difficult_work" defaultValue={entryValue(entry, "difficult_work", "work_difficulties")} />
          <InputField label="Har mængden af arbejdsopgaver været passende?" name="workload_fit" defaultValue={entryValue(entry, "workload_fit", "workload_suitable")} />
          <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-2"><span className="font-medium">Antal pauser</span><input type="number" min={0} max={1440} step={1} name="break_count" defaultValue={entryValue(entry, "break_count") ?? ""} className="focus-ring rounded-lg border border-funktion-line bg-white px-4 py-3" /></label>
          <label className="grid gap-2"><span className="font-medium">Samlet pausetid (minutter)</span><input type="number" min={0} max={1440} step={1} name="break_length" defaultValue={entryValue(entry, "break_length", "break_total_minutes") ?? ""} className="focus-ring rounded-lg border border-funktion-line bg-white px-4 py-3" /></label>
          <DiaryScale label="Belastning/pres 1-10" name="work_pressure" defaultValue={entryValue(entry, "work_pressure", "pressure_level")} />
          <DiaryScale label="Funktionsniveau 1-10" name="function_level" defaultValue={entryValue(entry, "function_level", "functional_level")} /></div>
          <TextAreaField label="Beskrivelse af pauser" name="break_description" defaultValue={entryValue(entry, "break_description")} />
          <TextAreaField label="Hvordan er det gået i forhold til kollegaer og samarbejde?" name="collaboration" defaultValue={entryValue(entry, "collaboration", "colleague_cooperation")} />
      </DiarySection>
      <DiarySection id="refleksion" number="6" title="Mine refleksioner" description="Det, du vil tage med videre, og andre vigtige oplysninger.">
          <TextAreaField label="Hvad vil du tage med i morgen?" name="tomorrow_takeaway" defaultValue={entryValue(entry, "tomorrow_takeaway", "take_to_tomorrow")} />
          <TextAreaField label="Andre vigtige kommentarer eller oplysninger" name="important_comments" defaultValue={entryValue(entry, "important_comments", "other_important_comments")} />
      </DiarySection>

      <div className="sticky bottom-0 flex flex-col gap-3 border-t border-funktion-line bg-white py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-2">
          <p className="text-sm text-black/70">{state.ok ? "Din registrering er gemt." : dirty ? "Du har ændringer, der ikke er gemt endnu." : "Dine oplysninger gemmes, når du trykker Gem dagbog."}</p>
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
