export const STORAGE_KEY = "my-workout:v1";
export const NOTE_LIMIT = 1000;
export const BACKUP_LIMIT = 16 * 1024 * 1024;
const FORMAT = "my-workout";
const VERSION = 1;

export function emptyData() {
  return { format: FORMAT, version: VERSION, unit: "lb", drafts: {}, history: [] };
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

function validDraftEntry(entry) {
  return object(entry) && setChecks(entry.sets) && string(entry.weight, 12)
    && unit(entry.unit) && note(entry.note) && [60, 90].includes(entry.restSeconds)
    && timestamp(entry.restEndsAt);
}

function validDraft(draft) {
  return object(draft) && id(draft.id) && timestamp(draft.updatedAt) && id(draft.step)
    && object(draft.entries)
    && Object.entries(draft.entries).every(([key, entry]) => id(key) && validDraftEntry(entry));
}

function validSession(session) {
  return object(session) && id(session.id) && id(session.workout) && string(session.name, 120)
    && timestamp(session.finishedAt) && day(session.day) && note(session.note)
    && Array.isArray(session.exercises) && session.exercises.every((entry) => (
      object(entry) && id(entry.exercise) && string(entry.name, 120) && string(entry.target, 120)
      && setChecks(entry.sets) && unit(entry.unit) && validWeight(entry.weight) && note(entry.note)
    ));
}

export function readBackup(text) {
  const backup = JSON.parse(text);
  if (!object(backup) || backup.format !== FORMAT || backup.version !== VERSION
    || !unit(backup.unit) || !object(backup.drafts) || !Array.isArray(backup.history)
    || !Object.entries(backup.drafts).every(([key, draft]) => id(key) && validDraft(draft))
    || !backup.history.every(validSession)) {
    throw new Error("Choose a valid My Workout backup file.");
  }
  return backup;
}

export function mergeBackups(current, backup) {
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
  return {
    ...current,
    drafts,
    history: [...history.values()].sort((a, b) => b.finishedAt - a.finishedAt),
  };
}
