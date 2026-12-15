import { WORKOUT_PROGRAMS } from "./program.js";

export const STORAGE_KEY = "my-workout:v2";
export const LEGACY_KEY = "my-workout:v1";
export const NOTE_LIMIT = 1000;
export const BACKUP_LIMIT = 16 * 1024 * 1024;
export const INTENSITIES = ["light", "moderate", "heavy"];
export const CARDIO_PACES = ["easy", "brisk"];
export const RATINGS = {
  easy: "Too easy",
  right: "Just right",
  difficult: "Too difficult",
};

const FORMAT = "my-workout";
const VERSION = 2;

export function emptyData() {
  return {
    format: FORMAT, version: VERSION, unit: "lb", drafts: {}, history: [],
    preferences: { intensity: "moderate", cardio: "brisk", reduced: false, heavyApproved: false, exercises: {} },
  };
}

export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index ? 2 : 4, "0"))
    .join("-");
}

export function dayDate(day) {
  return new Date(day + "T12:00:00");
}

export function weekOf(day) {
  const date = dayDate(day);
  date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return localDay(date);
}

export function parseWeight(raw) {
  const text = raw.trim();
  if (!text) return null;
  if (!/^\d*(?:[.,]\d+)?$/.test(text)) return NaN;
  const value = Number(text.replace(",", "."));
  return value <= 100000 ? value : NaN;
}

const object = (value) => value && typeof value === "object" && !Array.isArray(value);
const string = (value, limit) => typeof value === "string" && value.length <= limit;
const id = (value) => string(value, 80) && /^[a-z0-9][a-z0-9-]*$/.test(value)
  && !Object.hasOwn(Object.prototype, value);
const unit = (value) => value === "lb" || value === "kg";
const note = (value) => string(value, NOTE_LIMIT);
const setChecks = (value) => Array.isArray(value) && value.length <= 100
  && value.every((checked) => typeof checked === "boolean");
const timestamp = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
const day = (value) => string(value, 10) && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && localDay(dayDate(value)) === value;
const validWeight = (value) => value === null || (Number.isFinite(value) && value >= 0 && value <= 100000);

const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const optional = (value, test) => value === null || test(value);
const mode = (value) => INTENSITIES.includes(value);
const pace = (value) => CARDIO_PACES.includes(value);
const boolean = (value) => typeof value === "boolean";
const repCount = (value) => integer(value, 1, 100);
const seconds = (value) => integer(value, 1, 900);
const recordedReps = (value) => Array.isArray(value) && value.length <= 100
  && value.every((count) => optional(count, repCount));
const rating = (value) => optional(value, (choice) => typeof choice === "string" && Object.hasOwn(RATINGS, choice));
const eachEntry = (value, test) => object(value)
  && Object.entries(value).every(([key, entry]) => id(key) && test(entry));

function repRange(min, max) {
  return (min === null && max === null) || (repCount(min) && repCount(max) && min <= max);
}

function validPrescription(plan) {
  return object(plan) && integer(plan.sets, 1, 100) && string(plan.target, 120)
    && repRange(plan.repMin, plan.repMax) && optional(plan.intensity, mode)
    && optional(plan.cardio, pace) && seconds(plan.restSeconds);
}

function validExercisePreference(value) {
  return object(value) && optional(value.intensity, mode) && optional(value.sets, (count) => integer(count, 1, 12))
    && repRange(value.repMin, value.repMax) && optional(value.restSeconds, seconds)
    && validWeight(value.weight) && unit(value.unit) && optional(value.weightMode, mode) && validWeight(value.increment)
    && optional(value.substitute, id) && boolean(value.disabled) && boolean(value.reviewed);
}

function validPreferences(value) {
  return object(value) && mode(value.intensity) && pace(value.cardio)
    && boolean(value.reduced) && boolean(value.heavyApproved)
    && eachEntry(value.exercises, validExercisePreference);
}

function validDraftEntry(entry, legacy) {
  if (!object(entry) || !setChecks(entry.sets) || !string(entry.weight, 12)
    || !unit(entry.unit) || !note(entry.note)) return false;
  if (legacy) return [60, 90].includes(entry.restSeconds) && timestamp(entry.restEndsAt);
  return id(entry.exercise) && boolean(entry.weightEdited) && optional(entry.restSeconds, seconds)
    && recordedReps(entry.reps) && rating(entry.rating) && boolean(entry.pain)
    && boolean(entry.formOk) && boolean(entry.adjusted) && optional(entry.prescription, validPrescription);
}

function validDraft(draft, legacy) {
  return object(draft) && id(draft.id) && timestamp(draft.updatedAt) && id(draft.step)
    && (legacy || (Object.hasOwn(WORKOUT_PROGRAMS, draft.program)
      && mode(draft.intensity) && pace(draft.cardio) && boolean(draft.reduced)))
    && eachEntry(draft.entries, (entry) => validDraftEntry(entry, legacy));
}

function validSession(session, legacy) {
  return object(session) && id(session.id) && id(session.workout) && string(session.name, 120)
    && timestamp(session.finishedAt) && day(session.day) && note(session.note)
    && Array.isArray(session.exercises) && session.exercises.every((entry) => (
      object(entry) && id(entry.exercise) && string(entry.name, 120) && string(entry.target, 120)
      && setChecks(entry.sets) && unit(entry.unit) && validWeight(entry.weight) && note(entry.note)
      && (legacy || validSnapshotDetails(entry))
    ));
}

function validSnapshotDetails(entry) {
  return recordedReps(entry.reps) && rating(entry.rating) && boolean(entry.pain)
    && boolean(entry.formOk) && boolean(entry.adjusted) && optional(entry.prescription, validPrescription)
    && (entry.muscles === null || (object(entry.muscles) && id(entry.muscles.direct)
      && Array.isArray(entry.muscles.indirect) && entry.muscles.indirect.every(id)));
}

export function emptyFeedback() {
  return { reps: [], rating: null, pain: false, formOk: false, adjusted: false, prescription: null };
}

function migrateV1(backup) {
  const base = emptyData();
  const drafts = Object.fromEntries(Object.entries(backup.drafts).map(([day, draft]) => [day, {
    ...draft, program: "legacy", intensity: "moderate", cardio: "brisk", reduced: false,
    entries: Object.fromEntries(Object.entries(draft.entries).map(([exercise, entry]) => [
      exercise, { ...entry, exercise, weightEdited: Boolean(entry.weight), ...emptyFeedback() },
    ])),
  }]));
  const history = backup.history.map((session) => ({
    ...session,
    exercises: session.exercises.map((entry) => ({ ...entry, ...emptyFeedback(), muscles: null })),
  }));
  return { ...base, unit: backup.unit, drafts, history };
}

export function readBackup(text) {
  const backup = JSON.parse(text);
  const legacy = backup?.version === 1;
  if (!object(backup) || backup.format !== FORMAT || (!legacy && backup.version !== VERSION)
    || !unit(backup.unit) || (!legacy && !validPreferences(backup.preferences))
    || !eachEntry(backup.drafts, (draft) => validDraft(draft, legacy))
    || !Array.isArray(backup.history) || !backup.history.every((session) => validSession(session, legacy))) {
    throw new Error("Choose a valid My Workout backup file.");
  }
  const data = legacy ? migrateV1(backup) : backup;
  data.history.sort((a, b) => b.finishedAt - a.finishedAt);
  return data;
}

export function mergeBackups(current, backup, { restorePreferences = false } = {}) {
  const history = new Map(backup.history.map((session) => [session.id, session]));
  for (const session of current.history) history.set(session.id, session);

  const drafts = { ...current.drafts };
  for (const [workout, draft] of Object.entries(backup.drafts)) {
    if (!drafts[workout] || draft.updatedAt > drafts[workout].updatedAt) {
      drafts[workout] = draft;
    }
  }
  for (const [workout, draft] of Object.entries(drafts)) {
    if (history.has(draft.id)) delete drafts[workout];
  }

  const preferences = { ...current.preferences };
  if (restorePreferences) {
    const restored = Object.fromEntries(Object.entries(backup.preferences.exercises).map(([exercise, value]) => [
      exercise, { ...value, reviewed: false, intensity: value.intensity === "heavy" ? null : value.intensity },
    ]));
    preferences.exercises = { ...restored, ...preferences.exercises };
    if (!current.history.length && !Object.keys(current.drafts).length) {
      preferences.cardio = backup.preferences.cardio;
      preferences.reduced = backup.preferences.reduced;
      if (backup.preferences.intensity !== "heavy") preferences.intensity = backup.preferences.intensity;
    }
  }
  return { ...current, preferences, drafts, history: [...history.values()].sort((a, b) => b.finishedAt - a.finishedAt) };
}
