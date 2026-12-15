import {
  CURRENT_PROGRAM, EXERCISES, PACE_CONTROLLED, STRENGTH, SUBSTITUTIONS, WORKOUT_PROGRAMS,
} from "./program.js";
import { emptyFeedback, parseWeight, weekOf } from "./storage.js";

export const MODES = {
  light: { label: "Light", rest: [60, 90], seconds: 60, reserve: [4, 5] },
  moderate: { label: "Moderate", rest: [90, 120], seconds: 90, reserve: [2, 3] },
  heavy: { label: "Heavy", rest: [120, 180], seconds: 150, reserve: [2, 3] },
};

export const CARDIO = { easy: "Easy", brisk: "Brisk" };
const presets = new Map();
for (const [program, workouts] of Object.entries(WORKOUT_PROGRAMS)) {
  const byExercise = new Map();
  for (const workout of workouts) {
    for (const step of workout.exercises) {
      if (!byExercise.has(step.exercise)) byExercise.set(step.exercise, step);
    }
  }
  presets.set(program, byExercise);
}

export function workoutFor(id, draft) {
  return WORKOUT_PROGRAMS[draft?.program ?? CURRENT_PROGRAM]?.find((workout) => workout.id === id);
}

export function slotsFor(workout) {
  return workout.warmup ? [workout.warmup, ...workout.exercises] : workout.exercises;
}

export function defaultPreference(unit) {
  return {
    intensity: null, sets: null, repMin: null, repMax: null, restSeconds: null, weight: null, weightMode: null,
    unit, increment: null, substitute: null, disabled: false, reviewed: false,
  };
}

export function exercisePreference(data, exercise) {
  return data.preferences.exercises[exercise] ?? defaultPreference(data.unit);
}

export function selectedIntensity(value, approved) {
  return value === "heavy" && !approved ? "moderate" : value;
}

export function effectiveMode(exercise, selected, approved) {
  if (!STRENGTH[exercise]) return null;
  return selected === "heavy" && (!approved || !STRENGTH[exercise].heavy) ? "moderate" : selected;
}

export function availableExercise(data, exercise) {
  const definition = EXERCISES[exercise];
  const preference = exercisePreference(data, exercise);
  return Boolean(definition && !preference.disabled && (!definition.requiresReview || preference.reviewed));
}

export function exerciseName(exercise, legacy = false) {
  return legacy && exercise === "biceps-curl" ? "Biceps Curl" : EXERCISES[exercise].name;
}

export function substitutionChoices(exercise) {
  const related = SUBSTITUTIONS[exercise] ?? [];
  // A different resistance pattern can be chosen when a professional has reviewed it.
  const other = STRENGTH[exercise]
    ? Object.keys(STRENGTH).filter((key) => key !== exercise && !related.includes(key))
    : [];
  return { related, other };
}

export function presetFor(exercise, program = CURRENT_PROGRAM) {
  return presets.get(program)?.get(exercise)
    ?? [...presets.values()].find((entries) => entries.has(exercise))?.get(exercise);
}

export function hasWork(entry) {
  return Boolean(entry && (entry.sets.some(Boolean) || entry.reps.some(Boolean) || entry.note
    || entry.rating || entry.pain));
}

function prescription(base, exercise, draft, preference, approved) {
  const legacy = draft.program === "legacy";
  const intensity = legacy ? null : effectiveMode(exercise, preference.intensity ?? draft.intensity, approved);
  const cardio = !legacy && PACE_CONTROLLED.includes(exercise) ? draft.cardio : null;
  let sets = base.sets;
  let repMin = base.repMin ?? null;
  let repMax = base.repMax ?? null;
  if (intensity === "light") {
    sets = STRENGTH[exercise].lightSets ?? Math.min(3, Math.max(2, sets - 1));
    [repMin, repMax] = STRENGTH[exercise].lightReps ?? [12, 15];
  } else if (intensity === "heavy") {
    [repMin, repMax] = [5, 8];
  }

  if (!legacy) {
    sets = preference.sets ?? sets;
    if (draft.reduced && intensity) sets = Math.max(1, sets - 1);
    if (intensity === "heavy") sets = Math.min(5, sets);
    if (repMin !== null && preference.repMin !== null) {
      [repMin, repMax] = [preference.repMin, preference.repMax];
    }
  }
  const target = repMin === null ? base.target
    : `${repMin}${repMax === repMin ? "" : `–${repMax}`} reps${base.per ?? ""}`;
  const rest = MODES[intensity]?.seconds ?? 60;
  const requestedRest = legacy ? rest : preference.restSeconds ?? rest;
  const restSeconds = intensity === "heavy" ? Math.max(120, requestedRest) : requestedRest;
  return { sets, repMin, repMax, target, intensity, restSeconds, cardio };
}

export function resolveSteps(workout, draft, data, { ignoreSnapshot = false } = {}) {
  const legacy = draft.program === "legacy";
  return slotsFor(workout).map((base, order) => {
    const slot = base.exercise;
    const existing = draft.entries[slot];
    const substitute = exercisePreference(data, slot).substitute;
    const replacement = !legacy && substitute && presetFor(substitute, draft.program);
    const logged = hasWork(existing) && (existing.exercise === slot ? base : presetFor(existing.exercise, draft.program));
    const planned = logged || replacement || base;
    const exercise = planned.exercise;
    const candidate = prescription(planned, exercise, draft, exercisePreference(data, exercise), data.preferences.heavyApproved);
    const saved = existing?.exercise === exercise ? existing.prescription : null;
    const useSaved = saved && !ignoreSnapshot && (saved.intensity !== "heavy" || data.preferences.heavyApproved);
    const plan = { ...(useSaved ? saved : candidate) };
    const lastChecked = existing?.exercise === exercise ? existing.sets.lastIndexOf(true) : -1;
    plan.sets = Math.max(plan.sets, lastChecked + 1);
    return {
      ...plan, exercise, slot, order, warmup: Boolean(workout.warmup && order === 0),
      skipped: exercisePreference(data, slot).disabled || !availableExercise(data, exercise),
    };
  });
}

export function snapshotPrescription(step) {
  const { sets, repMin, repMax, target, intensity, restSeconds, cardio } = step;
  return { sets, repMin, repMax, target, intensity, restSeconds, cardio };
}

export function restSecondsFor(step, entry) {
  const minimum = step.intensity === "heavy" ? MODES.heavy.rest[0] : 1;
  return Math.max(minimum, entry.restSeconds ?? step.restSeconds);
}

export function recentWeight(history, exercise) {
  for (const session of history) {
    const entry = session.exercises.find((item) => item.exercise === exercise && item.weight !== null);
    if (entry) return entry;
  }
  return null;
}

export function blankEntry(step, data, legacy = false) {
  const preference = exercisePreference(data, step.exercise);
  const savedWeight = !legacy && preference.weightMode === step.intensity ? preference.weight : null;
  return {
    exercise: step.exercise,
    sets: Array(step.sets).fill(false),
    weight: savedWeight === null ? "" : String(savedWeight),
    weightEdited: false,
    unit: savedWeight === null ? recentWeight(data.history, step.exercise)?.unit ?? data.unit : preference.unit,
    note: "",
    restSeconds: null,
    ...emptyFeedback(),
  };
}

export function muscleGroups(exercise) {
  const muscle = STRENGTH[exercise];
  return muscle ? { direct: muscle.direct, indirect: muscle.indirect } : null;
}

export function volumeByWeek(history) {
  const weeks = new Map();
  for (const session of history) {
    const week = weekOf(session.day);
    if (!weeks.has(week)) weeks.set(week, {});
    const groups = weeks.get(week);
    for (const entry of session.exercises) {
      const muscles = entry.muscles ?? (!entry.prescription ? muscleGroups(entry.exercise) : null);
      const sets = entry.sets.filter(Boolean).length;
      if (!muscles || !sets) continue;
      groups[muscles.direct] ??= { direct: 0, indirect: 0 };
      groups[muscles.direct].direct += sets;
      for (const group of new Set(muscles.indirect)) {
        if (group === muscles.direct) continue;
        groups[group] ??= { direct: 0, indirect: 0 };
        groups[group].indirect += sets;
      }
    }
  }
  return weeks;
}

function recentFeedback(history, exercise) {
  const performed = [];
  for (const { day, exercises } of history) {
    const entries = exercises.filter((entry) => entry.exercise === exercise);
    const latest = entries.find((entry) => entry.pain) ?? entries.find((entry) => entry.sets.some(Boolean) || entry.rating);
    if (latest) performed.push({ ...latest, day });
    if (performed.length === 2) break;
  }
  return performed;
}

function samePrescription(entry, step) {
  const plan = entry.prescription;
  return plan && !entry.adjusted && plan.sets === step.sets && plan.repMin === step.repMin
    && plan.repMax === step.repMax && plan.intensity === step.intensity && plan.restSeconds === step.restSeconds;
}

function qualifies(entry, step) {
  return entry.rating === "easy" && entry.formOk && !entry.pain && samePrescription(entry, step)
    && entry.sets.length === step.sets && entry.sets.every((done, i) => done && entry.reps[i] >= step.repMax);
}

export function progression(data, step, current) {
  if (!STRENGTH[step.exercise] || current.pain) return null;
  const [last, before] = recentFeedback(data.history, step.exercise);
  if (!last || last.pain) return null;
  const comparable = samePrescription(last, step);
  if (last.rating === "difficult") return { action: "reduce", weight: comparable ? last.weight : null, unit: last.unit };
  if (last.rating === "right") return comparable ? { action: "keep", weight: last.weight, unit: last.unit } : null;
  if (!step.intensity || !step.repMax || !before || before.day === last.day
    || !(last.weight > 0) || before.weight !== last.weight || before.unit !== last.unit
    || !qualifies(last, step) || !qualifies(before, step)) return null;
  const weight = parseWeight(current.weight);
  if (weight !== null && (weight !== last.weight || current.unit !== last.unit)) return null;
  const preference = exercisePreference(data, step.exercise);
  const increment = preference.unit === last.unit ? preference.increment : null;
  if (increment > last.weight / 10 || last.weight + increment > 100000) {
    return { action: "keep", weight: last.weight, unit: last.unit, largeIncrement: true };
  }
  const suggestion = increment > 0 ? last.weight + increment : null;
  return { action: "increase", weight: last.weight, unit: last.unit, suggestion };
}
