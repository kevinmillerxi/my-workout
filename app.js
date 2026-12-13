import { EXERCISES, STRENGTH } from "./program.js";
import {
  BACKUP_LIMIT, INTENSITIES, LEGACY_KEY, NOTE_LIMIT, STORAGE_KEY,
  emptyData, localDay, mergeBackups, parseWeight, readBackup,
} from "./storage.js";
import {
  formatDay, formatWeight, html, icon, renderHome, renderSafety,
} from "./ui.js";
import { changeChart, changeVolume, renderProgress } from "./progress.js";

import {
  MODES, blankEntry, defaultPreference, effectiveMode, exerciseName, exercisePreference, hasWork, muscleGroups,
  recentWeight, resolveSteps, selectedIntensity, slotsFor, snapshotPrescription, substitutionChoices, workoutFor,
} from "./training.js";
import {
  cardioCue, exerciseDose, feedbackPanel, renderEmptyWorkout, renderExerciseOptions, renderExerciseSettings,
  renderStart, repetitionsPanel, suggestionText, workoutSettings,
} from "./training-ui.js";

const main = document.querySelector("#main");
const storageBanner = document.querySelector("#storage-alert");
const liveRegion = document.querySelector("#announcement");
const get = (selector) => main.querySelector(selector);
let data = emptyData();
let savedText;
let savedLegacy;
let storageBlocked = false;
let unsaved = false;
let active = null;
let timerInterval;
let announcedTimer;
let chartExercise;
let volumeWeek;
let currentDay = localDay();
let swipe;

function warnStorage(message = "") {
  storageBanner.hidden = !message;
  if (storageBanner.textContent !== message) storageBanner.textContent = message;
}

function syncData() {
  if (unsaved) return;
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (text === savedText && legacy === savedLegacy) return;
    const current = text === null ? null : readBackup(text);
    storageBlocked = false;
    let next = current ?? emptyData();
    if (legacy !== null) {
      try {
        const imported = readBackup(legacy);
        next = current ? mergeBackups(current, imported) : imported;
      } catch (error) {
        if (!current) throw error;
      }
    }
    data = next;
    savedText = text;
    savedLegacy = legacy;
    warnStorage();
    if (legacy !== null && JSON.stringify(next) !== text) {
      try {
        persist(next);
      } catch {
        unsaved = true;
        warnStorage("The updated data could not be saved. Your original data is still on this device. Export a backup before closing.");
      }
    }
  } catch {
    storageBlocked = true;
    warnStorage("Workout data could not be read on this device.");
  }
}

function persist(next) {
  if (storageBlocked) throw new Error("Stored data could not be read.");
  const text = JSON.stringify(next);
  localStorage.setItem(STORAGE_KEY, text);
  savedText = text;
  data = next;
  unsaved = false;
  warnStorage();
}

function save(change) {
  syncData();
  const result = change(data);
  try {
    persist(data);
  } catch {
    unsaved = true;
    warnStorage("Changes could not be saved on this device. Export a backup before closing the app.");
  }
  return result;
}

function announce(message) {
  liveRegion.textContent = message;
}

function currentRoute() {
  return location.hash.slice(1).split("/");
}

function newDraft(workout, preferences, intensity, cardio) {
  const id = crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint32Array(4))]
    .map((number) => number.toString(16)).join("-");
  return {
    id, updatedAt: Date.now(), program: "full-body", entries: {},
    step: slotsFor(workout)[0].exercise, intensity, cardio, reduced: preferences.reduced,
  };
}

function beginWorkout(intensity, cardio) {
  const [route, id] = currentRoute();
  const workout = route === "workout" ? workoutFor(id) : null;
  if (!workout) return;
  save((latest) => {
    if (latest.drafts[id]) return;
    const preferences = latest.preferences;
    const mode = selectedIntensity(intensity ?? preferences.intensity, preferences.heavyApproved);
    const draft = newDraft(workout, preferences, mode, cardio ?? preferences.cardio);
    const first = resolveSteps(workout, draft, latest).find((step) => !step.skipped);
    if (!first) return;
    if (intensity) preferences.intensity = mode;
    if (cardio) preferences.cardio = cardio;
    draft.step = first.slot;
    latest.drafts[id] = draft;
  });
  render(true);
}

function entryFor(context) {
  const { workout, step } = context;
  const draft = data.drafts[workout.id];
  const entry = draft?.entries[step.slot];
  if (entry?.exercise === step.exercise && (entry.weightEdited || entry.sets.some(Boolean))) return entry;
  const fallback = context.fallback ??= blankEntry(step, data, draft?.program === "legacy");
  return entry?.exercise === step.exercise ? { ...entry, weight: fallback.weight, unit: fallback.unit } : fallback;
}

function editSession(change) {
  const context = active;
  const updated = save((latest) => {
    const draft = latest.drafts[context.workout.id];
    if (draft?.id !== context.id) return false;
    draft.updatedAt = Date.now();
    change(draft, latest);
    return true;
  });
  if (!updated) location.hash = "#workouts";
  return updated;
}

function editDraft(change) {
  const { step } = active;
  return editSession((draft, latest) => {
    let entry = draft.entries[step.slot];
    if (entry?.exercise !== step.exercise) {
      entry = draft.entries[step.slot] = blankEntry(step, latest, draft.program === "legacy");
    } else if (!entry.weightEdited && !entry.sets.some(Boolean)) {
      const preferred = blankEntry(step, latest, draft.program === "legacy");
      entry.weight = preferred.weight;
      entry.unit = preferred.unit;
    }
    change(draft, entry, latest);
  });
}

function imageFor(key) {
  const art = EXERCISES[key].art;
  return `
    <figure class="exercise-art">
      <img src="./assets/exercises/${key}.webp" width="960" height="448" alt="${html(art.alt)}">
      <figcaption><span>Start</span><span>${html(art.finish ?? "Finish")}</span></figcaption>
    </figure>`;
}

function setControls(step, entry) {
  const activity = step.sets === 1 && step.repMin === null;
  return `<fieldset class="set-control">
    <legend class="sr-only">${activity ? "Activity completion" : "Completed sets"}</legend>
    <div class="set-checks">
      ${Array.from({ length: step.sets }, (_, i) => `
        <label class="set-check">
          <input type="checkbox" data-set="${i}" ${entry.sets[i] ? "checked" : ""}>
          <span class="checkmark">${icon("check", 16)}</span>
          <span>${activity ? "Mark complete" : `Set ${i + 1}`}</span>
        </label>`).join("")}
    </div>
  </fieldset>`;
}

function weightInputs(entry, previous) {
  return `
    <div class="weight-fields">
      <label for="weight" class="field-label">Weight <span class="muted">· optional</span></label>
      <div class="weight-input-row">
        <input id="weight" type="text" inputmode="decimal" maxlength="12" autocomplete="off"
          placeholder="Enter weight" value="${html(entry.weight)}" aria-describedby="last-weight weight-error">
        <select id="weight-unit" aria-label="Weight unit">
          <option ${entry.unit === "lb" ? "selected" : ""} value="lb">lb</option>
          <option ${entry.unit === "kg" ? "selected" : ""} value="kg">kg</option>
        </select>
      </div>
      <p class="muted small-text" id="last-weight">${previous
        ? `Previous weight ${formatWeight(previous.weight)} ${previous.unit}`
        : "Previous weight will appear here."}</p>
      <p class="field-error" id="weight-error" hidden>Enter a number from 0 to 100,000.</p>
    </div>`;
}

function restDuration(step, entry) {
  return Math.max(step.intensity === "heavy" ? 120 : 1, entry.restSeconds ?? step.restSeconds);
}

function restTimer(step, entry) {
  const current = restDuration(step, entry);
  const options = [...new Set([...(MODES[step.intensity]?.rest ?? [60, 90]), step.restSeconds, current])]
    .sort((a, b) => a - b);
  return `
    <div class="timer-box">
      <div class="timer-heading">
        <span class="section-icon">${icon("timer", 20)}</span>
        <strong>Rest timer</strong>
        <span role="timer" class="timer-time" id="timer-time" aria-live="off"></span>
      </div>
      <div class="timer-actions">
        <select id="rest-length" aria-label="Rest duration">
          ${options.map((seconds) => `<option value="${seconds}" ${current === seconds ? "selected" : ""}>${seconds} sec</option>`).join("")}
        </select>
        <button class="button secondary" type="button" data-action="timer-start">Start</button>
        <button class="plain-button" type="button" data-action="timer-reset">Reset</button>
      </div>
      <p class="small-text muted" id="rest-done" hidden>Rest finished</p>
    </div>`;
}

function renderExercise(context) {
  const { workout, draft, step, index, steps } = context;
  const entry = entryFor(context);
  const exercise = EXERCISES[step.exercise];
  const name = step.cardio === "easy" ? "Easy Treadmill Walking" : exerciseName(step.exercise, draft.program === "legacy");
  const hasWarmup = Boolean(steps[0]?.warmup);
  const number = index + (hasWarmup ? 0 : 1);
  const total = steps.length - Number(hasWarmup);
  const last = index === steps.length - 1;
  const activity = step.sets === 1 && step.repMin === null;
  const format = activity ? step.target : `${step.sets} ${step.sets === 1 ? "set" : "sets"} · ${step.target}`;
  const artKey = exercise.illustration ?? step.exercise;
  const image = EXERCISES[artKey].art ? imageFor(artKey) : "";
  const cue = cardioCue(step);
  const instructions = cue ? [cue, ...exercise.instructions.slice(1)] : exercise.instructions;
  const suggestion = suggestionText(data, step, entry);
  return `
    <article class="exercise-page">
      <a class="back-link" href="#workouts">${icon("back", 19)} Workouts</a>
      <div class="exercise-heading">
        <p class="exercise-day"><span class="section-icon">${icon(workout.icon, 18)}</span> ${workout.day} · ${workout.name}</p>
        <h1 id="title" tabindex="-1">${html(name)}</h1>
        <div class="exercise-indicator">
          <span id="exercise-position">${step.warmup ? "Warm-up" : `Exercise ${number} of ${total}`}</span>
          <progress value="${number}" max="${Math.max(1, total)}" aria-labelledby="exercise-position"></progress>
        </div>
      </div>
      ${workoutSettings(workout, draft, data)}
      <div class="exercise-grid" data-swipe>
        <div class="exercise-guide">
          ${image ? `${image}
            ${exercise.extraArt ? `<details class="data-details alternate-art"><summary>Shoulder movement illustration</summary>${imageFor(exercise.extraArt)}</details>` : ""}
            <a class="art-review" href="#safety">${icon("shield", 15)} Illustration pending physiotherapist review</a>`
          : `<div class="activity-visual" aria-hidden="true">
            ${icon(["easy-walk", "brisk-walk", "incline-walk"].includes(step.exercise) ? "walk" : "wind", 50)}
            <span>${html(step.target)}</span>
          </div>`}
          <section class="surface content-card instructions">
            <h2>How to do it</h2>
            <ol>${instructions.map((line) => `<li>${html(line)}</li>`).join("")}</ol>
            <div class="form-tip">
              ${icon("shield", 20)}
              <div><h3>Form tip</h3><p>${html(exercise.tip)}</p></div>
            </div>
          </section>
        </div>
        <section class="surface content-card exercise-log" aria-labelledby="log-title">
          <div class="card-heading">
            <h2 id="log-title">${activity ? "Activity" : "Your sets"}</h2>
            <span class="section-icon">${icon(activity ? "clock" : "dumbbell", 20)}</span>
          </div>
          <p class="exercise-target">${html(format)}</p>
          ${exerciseDose(step)}
          ${setControls(step, entry)}
          ${exercise.weight ? weightInputs(entry, recentWeight(data.history, step.exercise)) : ""}
          <p id="weight-suggestion" class="small-text weight-suggestion" ${suggestion ? "" : "hidden"}>${html(suggestion)}</p>
          ${repetitionsPanel(step, entry)}
          ${restTimer(step, entry)}
          ${feedbackPanel(step, entry)}
          <details class="exercise-note" ${entry.note ? "open" : ""}>
            <summary>${icon("note", 19)} Add a note</summary>
            <label class="sr-only" for="exercise-note">Exercise note</label>
            <textarea id="exercise-note" maxlength="${NOTE_LIMIT}" rows="3" placeholder="Anything to remember?">${html(entry.note)}</textarea>
          </details>
          <a class="text-link" href="#exercise-options/${step.exercise}/${workout.id}">Customize exercise ${icon("chevron", 16)}</a>
          ${step.slot !== step.exercise ? `<a class="text-link replacement-link" href="#exercise-options/${step.slot}/${workout.id}">Manage substitute</a>` : ""}
        </section>
      </div>
      <div class="exercise-navigation">
        <button class="button secondary" type="button" data-action="previous" ${index === 0 ? "disabled" : ""}>
          ${icon("back", 19)} Previous
        </button>
        <button class="button primary" type="button" data-action="${last ? "finish" : "next"}">
          ${last ? "Finish workout" : "Next exercise"} ${icon(last ? "check" : "arrow", 20)}
        </button>
      </div>
    </article>`;
}

function loggedSets(session) {
  return session.exercises.reduce((result, entry) => ({
    checked: result.checked + entry.sets.filter(Boolean).length,
    total: result.total + entry.sets.length,
  }), { checked: 0, total: 0 });
}

function renderCompletion(session) {
  const { checked, total } = loggedSets(session);
  return `
    <section class="surface completion-card">
      <span class="completion-check">${icon("check", 36)}</span>
      <h1 id="title" tabindex="-1">Workout complete</h1>
      <p class="completion-subtitle">${html(session.name)} · ${html(formatDay(session.day))}</p>
      <p class="muted">${checked} of ${total} sets and activities logged</p>
      <div class="completion-note">
        <label class="field-label" for="session-note">Workout note <span class="muted">· optional</span></label>
        <textarea id="session-note" maxlength="${NOTE_LIMIT}" rows="3" placeholder="Anything to remember next time?">${html(session.note)}</textarea>
      </div>
      <div class="completion-actions">
        <a class="button primary" href="#workouts">Back to workouts ${icon("arrow", 19)}</a>
        <a class="text-link" href="#progress">View progress</a>
      </div>
    </section>`;
}

function stepIndex(steps, requested, allSteps) {
  const direct = steps.findIndex((step) => step.slot === requested);
  if (direct >= 0) return direct;
  const order = allSteps.find((step) => step.slot === requested)?.order ?? 0;
  const next = steps.findIndex((step) => step.order >= order);
  return next >= 0 ? next : Math.max(0, steps.length - 1);
}

function render(focus = false) {
  clearInterval(timerInterval);
  announcedTimer = null;
  swipe = null;
  active = null;
  currentDay = localDay();
  syncData();
  const [route, id, day] = currentRoute();
  const draft = route === "workout" ? data.drafts[id] : null;
  const workout = route === "workout" ? workoutFor(id, draft) : null;
  const session = route === "complete" ? data.history.find((item) => item.id === id) : null;
  const tab = route === "progress" ? "progress" : "workouts";

  if (workout && draft) {
    const all = resolveSteps(workout, draft, data);
    const steps = all.filter((step) => !step.skipped);
    const index = stepIndex(steps, draft.step, all);
    active = { workout, draft, steps, index, step: steps[index], id: draft.id };
    if (active.step) {
      main.innerHTML = renderExercise(active);
      updateTimer();
      timerInterval = window.setInterval(updateTimer, 250);
      weightIsValid();
    } else {
      main.innerHTML = renderEmptyWorkout(workout, draft, Object.values(draft.entries).some(hasWork));
    }
  } else if (workout) {
    const preview = newDraft(workout, data.preferences, data.preferences.intensity, data.preferences.cardio);
    main.innerHTML = resolveSteps(workout, preview, data).some((step) => !step.skipped)
      ? renderStart(workout, data) : renderEmptyWorkout(workout);
  } else if (session) {
    main.innerHTML = renderCompletion(session);
  } else if (route === "progress") {
    main.innerHTML = renderProgress(data, chartExercise, volumeWeek);
  } else if (route === "safety") {
    main.innerHTML = renderSafety();
  } else if (route === "exercise-settings") {
    main.innerHTML = renderExerciseSettings(data);
  } else if (route === "exercise-options" && Object.hasOwn(EXERCISES, id)) {
    main.innerHTML = renderExerciseOptions(id, workoutFor(day, data.drafts[day]), data);
  } else {
    main.innerHTML = renderHome(data);
  }

  for (const link of document.querySelectorAll("[data-tab]")) {
    const selected = link.dataset.tab === tab;
    link.classList.toggle("active", selected);
    if (selected && (route === tab || !route)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const title = get("h1");
  document.title = route && route !== "workouts" ? `${title.textContent} · My Workout` : "My Workout";
  if (focus) {
    window.scrollTo(0, 0);
    title.focus({ preventScroll: true });
  }
}

function updateTimer() {
  if (!active?.step) return;
  const entry = entryFor(active);
  const restSeconds = restDuration(active.step, entry);
  const { restEndsAt } = entry;
  const seconds = restEndsAt ? Math.max(0, Math.min(restSeconds, Math.ceil((restEndsAt - Date.now()) / 1000))) : restSeconds;
  const display = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const time = main.querySelector("#timer-time");
  const reset = main.querySelector('[data-action="timer-reset"]');
  const start = main.querySelector('[data-action="timer-start"]');
  const finished = Boolean(restEndsAt && seconds === 0);
  const status = main.querySelector("#rest-done");
  if (time.textContent !== display) time.textContent = display;
  if (status.hidden !== !finished) status.hidden = !finished;
  reset.disabled = !restEndsAt;
  const label = restEndsAt && !finished ? "Restart" : "Start";
  if (start.textContent !== label) start.textContent = label;
  if (finished && announcedTimer !== restEndsAt) {
    announce("Rest finished.");
    announcedTimer = restEndsAt;
  }
}

function weightIsValid(focus = false) {
  const input = main.querySelector("#weight");
  if (!input) return true;
  const valid = !Number.isNaN(parseWeight(input.value));
  input.setAttribute("aria-invalid", String(!valid));
  main.querySelector("#weight-error").hidden = valid;
  if (focus && !valid) input.focus();
  return valid;
}

function fieldsAreValid() {
  if (!weightIsValid(true)) return false;
  const invalid = get("[data-reps]:invalid");
  if (invalid) {
    invalid.reportValidity();
    return false;
  }
  return true;
}

function updateSuggestion() {
  const node = get("#weight-suggestion");
  if (!node || !active?.step) return;
  node.textContent = suggestionText(data, active.step, entryFor(active));
  node.hidden = !node.textContent;
}

function moveStep(direction) {
  const next = active.steps[active.index + direction];
  if (!next || (direction > 0 && !fieldsAreValid())) return;
  if (editSession((draft) => { draft.step = next.slot; })) render(true);
}

function finishWorkout() {
  if (!fieldsAreValid()) return;
  const context = active;
  const draft = data.drafts[context.workout.id];
  const invalid = context.steps.find((step) => EXERCISES[step.exercise].weight
    && draft.entries[step.slot]?.exercise === step.exercise
    && Number.isNaN(parseWeight(draft.entries[step.slot].weight)));
  if (invalid) {
    if (editSession((item) => { item.step = invalid.slot; })) {
      render(true);
      weightIsValid(true);
    }
    return;
  }

  const id = save((latest) => {
    if (latest.history.some((session) => session.id === context.id)) return context.id;
    const current = latest.drafts[context.workout.id];
    if (current?.id !== context.id) return null;
    const legacy = current.program === "legacy";
    const exercises = resolveSteps(context.workout, current, latest).flatMap((step) => {
      const logged = current.entries[step.slot];
      const entry = logged?.exercise === step.exercise ? logged : blankEntry(step, latest, legacy);
      if (step.skipped && !hasWork(entry)) return [];
      const plan = entry.prescription ?? snapshotPrescription(step);
      const sets = Array.from({ length: Math.max(plan.sets, entry.sets.lastIndexOf(true) + 1) },
        (_, index) => Boolean(entry.sets[index]));
      const weight = EXERCISES[step.exercise].weight && (entry.weightEdited || sets.some(Boolean))
        ? parseWeight(entry.weight) : null;
      return [{
        exercise: step.exercise,
        name: step.cardio === "easy" ? "Easy Treadmill Walking" : exerciseName(step.exercise, legacy),
        target: plan.target, sets, unit: entry.unit, note: entry.note,
        weight: Number.isNaN(weight) ? null : weight,
        reps: entry.reps.slice(0, sets.length), rating: entry.rating, pain: entry.pain,
        formOk: entry.formOk, adjusted: entry.adjusted, prescription: { ...plan, sets: sets.length },
        muscles: muscleGroups(step.exercise),
      }];
    });
    if (!exercises.length) return null;
    latest.history.unshift({
      id: current.id, workout: context.workout.id, name: context.workout.name,
      finishedAt: Date.now(), day: localDay(), exercises, note: "",
    });
    delete latest.drafts[context.workout.id];
    return current.id;
  });
  location.hash = id ? `#complete/${id}` : "#workouts";
}

function reportBackup(message, error = false) {
  const status = main.querySelector("#backup-status");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("field-error", error);
  status.hidden = false;
}

function exportBackup() {
  syncData();
  const file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `my-workout-backup-${localDay()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  reportBackup("Backup file ready to save.");
}

async function importBackup(file) {
  if (!file) return;
  let imported;
  try {
    if (file.size > BACKUP_LIMIT) throw new Error("File is too large.");
    imported = readBackup(await file.text());
  } catch {
    reportBackup("Choose a valid My Workout backup under 16 MB.", true);
    return;
  }
  try {
    syncData();
    persist(mergeBackups(data, imported, { restorePreferences: true }));
  } catch {
    reportBackup("The merged backup could not be saved. Your existing data is still available.", true);
    return;
  }
  if (location.hash === "#progress") {
    render();
    main.querySelector('[data-action="import"]').focus();
    reportBackup("Backup imported. Existing workouts were kept.");
  }
}

function refreshControls(selector) {
  const settingsOpen = get("#workout-settings")?.open;
  const clearanceOpen = get(".clearance-details")?.open;
  render();
  if (settingsOpen && get("#workout-settings")) get("#workout-settings").open = true;
  if (clearanceOpen && get(".clearance-details")) get(".clearance-details").open = true;
  get(selector)?.focus({ preventScroll: true });
}

function changeWorkoutPreference(key, value, selector) {
  const change = (latest) => {
    latest.preferences[key] = key === "intensity" ? selectedIntensity(value, latest.preferences.heavyApproved) : value;
    if (active) {
      const draft = latest.drafts[active.workout.id];
      if (draft?.id === active.id && draft.program !== "legacy") {
        draft[key] = latest.preferences[key];
        draft.updatedAt = Date.now();
      }
    }
  };
  save(change);
  refreshControls(selector);
}

function formPreference(form) {
  const key = form.dataset.exerciseForm;
  const input = new FormData(form);
  const previous = exercisePreference(data, key);
  const number = (name) => input.get(name) ? Number(input.get(name)) : null;
  const repMin = number("repMin");
  const repMax = number("repMax");
  const weight = parseWeight(input.get("weight") ?? "");
  const increment = parseWeight(input.get("increment") ?? "");
  if ((repMin === null) !== (repMax === null) || repMin > repMax) {
    throw new Error("Set both rep limits, with the lower number first.");
  }
  if (Number.isNaN(weight) || Number.isNaN(increment) || increment === 0) {
    throw new Error("Enter a valid weight or leave it blank. A weight increase must be greater than zero.");
  }
  const intensity = input.get("intensity");
  const day = form.dataset.return.split("/")[1];
  const weightMode = input.get("weightMode");
  const draftMode = data.drafts[day]?.intensity ?? data.preferences.intensity;
  const preferredMode = effectiveMode(key, intensity || draftMode, data.preferences.heavyApproved);
  const substitute = input.get("substitute");
  const choices = substitutionChoices(key);
  return {
    intensity: INTENSITIES.includes(intensity) ? intensity : null,
    sets: number("sets"), repMin, repMax,
    restSeconds: number("restSeconds"), weight, increment,
    weightMode: weight === null ? null : INTENSITIES.includes(weightMode) ? weightMode : preferredMode,
    unit: input.get("unit") === "kg" ? "kg" : input.get("unit") === "lb" ? "lb" : previous.unit,
    substitute: [...choices.related, ...choices.other].includes(substitute) ? substitute : null,
    disabled: input.has("disabled"), reviewed: input.has("reviewed"),
  };
}

function saveExercisePreference(form, restore = false) {
  const key = form.dataset.exerciseForm;
  const day = form.dataset.return.split("/")[1];
  let preference;
  try {
    const previous = exercisePreference(data, key);
    preference = restore
      ? { ...defaultPreference(data.unit), disabled: previous.disabled, reviewed: previous.reviewed }
      : formPreference(form);
  } catch (error) {
    const note = get("#preference-error");
    note.textContent = error.message;
    note.hidden = false;
    return;
  }
  save((latest) => {
    const draft = latest.drafts[day];
    const workout = workoutFor(day, draft);
    const before = exercisePreference(latest, key);
    const previous = workout && draft ? resolveSteps(workout, draft, latest) : [];
    latest.preferences.exercises[key] = preference;
    if (!draft || draft.program === "legacy") return;
    const visible = previous.filter((step) => !step.skipped);
    const step = visible[stepIndex(visible, draft.step, previous)];
    if (!step || step.exercise !== key) return;
    const entry = draft.entries[step.slot];
    const next = resolveSteps(workout, draft, latest, { ignoreSnapshot: true }).find((item) => item.slot === step.slot);
    if (!entry || next.skipped || next.exercise !== key) return;
    if (before.restSeconds !== preference.restSeconds) {
      entry.restSeconds = null;
      entry.restEndsAt = 0;
    }
    if (entry.prescription && ["sets", "repMin", "repMax", "intensity", "restSeconds"].some((field) => before[field] !== preference[field])) {
      entry.adjusted = true;
      entry.prescription = snapshotPrescription(next);
    }
    if (!entry.weightEdited && !entry.sets.some(Boolean)) {
      const preferred = blankEntry(next, latest);
      entry.weight = preferred.weight;
      entry.unit = preferred.unit;
    }
    draft.updatedAt = Date.now();
  });
  announce(restore ? "Default prescription restored." : "Exercise settings saved.");
  location.hash = form.dataset.return;
}

main.addEventListener("submit", (event) => {
  if (!event.target.matches("[data-exercise-form]")) return;
  event.preventDefault();
  saveExercisePreference(event.target);
});

main.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  const { action, choice } = button.dataset;
  switch (action) {
    case "next": moveStep(1); break;
    case "previous": moveStep(-1); break;
    case "finish": finishWorkout(); break;
    case "start-intensity": beginWorkout(choice); break;
    case "start-cardio": beginWorkout(null, choice); break;
    case "set-intensity":
      changeWorkoutPreference("intensity", choice, `[data-action="set-intensity"][data-choice="${choice}"]`);
      break;
    case "set-pace":
      changeWorkoutPreference("cardio", choice, `[data-action="set-pace"][data-choice="${choice}"]`);
      break;
    case "open-exercise-settings":
      location.hash = `#exercise-options/${get("#exercise-picker").value}`;
      break;
    case "reset-exercise":
      saveExercisePreference(button.form, true);
      break;
    case "timer-start":
      if (editDraft((_, entry) => {
        entry.restSeconds = restDuration(active.step, entry);
        entry.restEndsAt = Date.now() + entry.restSeconds * 1000;
      })) {
        announce("Rest timer started.");
        updateTimer();
      }
      break;
    case "timer-reset":
      if (editDraft((_, entry) => { entry.restEndsAt = 0; })) {
        announce("Rest timer reset.");
        updateTimer();
        get('[data-action="timer-start"]').focus();
      }
      break;
    case "export": exportBackup(); break;
    case "import": get("#backup-file").click(); break;
  }
});

main.addEventListener("input", (event) => {
  const field = event.target;
  if (field.id === "weight") {
    editDraft((_, entry) => {
      entry.weight = field.value;
      entry.weightEdited = true;
    });
    weightIsValid();
    updateSuggestion();
  } else if (field.matches("[data-reps]") && field.validity.valid) {
    editDraft((_, entry) => { entry.reps[Number(field.dataset.reps)] = field.value === "" ? null : Number(field.value); });
  } else if (field.id === "exercise-note") {
    editDraft((_, entry) => { entry.note = field.value; });
  } else if (field.id === "session-note") {
    const [, id] = currentRoute();
    save((latest) => {
      const session = latest.history.find((item) => item.id === id);
      if (session) session.note = field.value;
    });
  }
});

main.addEventListener("change", (event) => {
  const field = event.target;
  if (field.matches("input[data-set]")) {
    editDraft((_, entry) => {
      entry.sets[Number(field.dataset.set)] = field.checked;
      if (field.checked) {
        entry.prescription ??= snapshotPrescription({ ...active.step, restSeconds: restDuration(active.step, entry) });
      }
    });
  } else if (field.id === "weight-unit") {
    editDraft((_, entry, latest) => {
      entry.unit = latest.unit = field.value;
      entry.weightEdited = true;
    });
    updateSuggestion();
  } else if (field.id === "rest-length") {
    editDraft((_, entry) => {
      entry.restSeconds = Number(field.value);
      if (entry.prescription && entry.prescription.restSeconds !== entry.restSeconds) entry.adjusted = true;
      entry.restEndsAt = 0;
    });
    updateTimer();
  } else if (field.name === "difficulty") {
    editDraft((_, entry) => { entry.rating = field.value; });
  } else if (field.id === "form-ok") {
    editDraft((_, entry) => { entry.formOk = field.checked; });
  } else if (field.id === "exercise-pain") {
    editDraft((_, entry) => { entry.pain = field.checked; });
    get("#pain-message").hidden = !field.checked;
    updateSuggestion();
  } else if (field.id === "heavy-approved") {
    save((latest) => { latest.preferences.heavyApproved = field.checked; });
    refreshControls("#heavy-approved");
  } else if (field.id === "reduced-volume") {
    changeWorkoutPreference("reduced", field.checked, "#reduced-volume");
  } else if (field.id === "chart-exercise") {
    chartExercise = field.value;
    changeChart(data.history, chartExercise);
  } else if (field.id === "volume-week") {
    volumeWeek = field.value;
    changeVolume(data.history, volumeWeek);
  } else if (field.id === "backup-file") {
    importBackup(field.files[0]);
    field.value = "";
  }
});

main.addEventListener("touchstart", (event) => {
  swipe = null;
  if (!active?.step || event.touches.length !== 1 || !event.target.closest("[data-swipe]")
    || event.target.closest("a, button, input, label, select, textarea, summary")) return;
  const touch = event.touches[0];
  if (touch.clientX < 24 || touch.clientX > window.innerWidth - 24) return;
  swipe = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
}, { passive: true });

main.addEventListener("touchcancel", () => { swipe = null; }, { passive: true });
main.addEventListener("touchend", (event) => {
  if (!active?.step || !swipe) return;
  const touch = Array.from(event.changedTouches).find((item) => item.identifier === swipe.id);
  if (touch) {
    const dx = touch.clientX - swipe.x;
    const dy = touch.clientY - swipe.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35) moveStep(dx < 0 ? 1 : -1);
  }
  swipe = null;
}, { passive: true });

document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
window.addEventListener("hashchange", () => render(true));
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== LEGACY_KEY) return;
  const approval = data.preferences.heavyApproved;
  syncData();
  if ((!active && currentRoute()[0] !== "complete") || approval !== data.preferences.heavyApproved) render();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (!active && localDay() !== currentDay) render();
  updateTimer();
});

render();

if ("serviceWorker" in navigator) {
  const updateBanner = document.querySelector("#update-banner");
  let updating = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (updating) location.reload();
  });
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((registration) => {
    let lastUpdateCheck = Date.now();
    const checkWaiting = () => {
      updateBanner.hidden = !(registration.waiting && navigator.serviceWorker.controller);
    };
    checkWaiting();
    registration.addEventListener("updatefound", () => {
      registration.installing?.addEventListener("statechange", checkWaiting);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || !navigator.onLine || Date.now() - lastUpdateCheck < 60_000) return;
      lastUpdateCheck = Date.now();
      registration.update().then(checkWaiting).catch(() => {});
    });
    document.querySelector("#install-update").addEventListener("click", () => {
      if (unsaved) {
        announce("Export a backup of your unsaved changes before updating.");
        return;
      }
      if (registration.waiting) {
        updating = true;
        registration.waiting.postMessage("activate");
      }
    });
  }).catch(() => {
    announce("Offline setup is unavailable. Reopen the app while connected to try again.");
  });
}
