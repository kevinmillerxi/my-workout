import { EXERCISES, WORKOUTS } from "./program.js";
import {
  BACKUP_LIMIT, NOTE_LIMIT, STORAGE_KEY, emptyData, localDay, mergeBackups, parseWeight, readBackup,
} from "./storage.js";
import {
  formatDay, formatWeight, html, icon, renderHome, renderSafety,
} from "./ui.js";
import { changeChart, renderProgress } from "./progress.js";

const main = document.querySelector("#main");
const storageBanner = document.querySelector("#storage-alert");
const liveRegion = document.querySelector("#announcement");
const definitions = new Map(WORKOUTS.map((workout) => [workout.id, workout]));
let data = emptyData();
let savedText;
let unsaved = false;
let active = null;
let timerInterval;
let announcedTimer;
let chartExercise;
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
    if (text === savedText) return;
    data = text === null ? emptyData() : readBackup(text);
    savedText = text;
    warnStorage();
  } catch {
    warnStorage("Workout data could not be read on this device.");
  }
}

function persist(next) {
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

function newDraft(step) {
  const id = crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint32Array(4))]
    .map((number) => number.toString(16)).join("-");
  return { id, updatedAt: Date.now(), step, entries: {} };
}

function stepsFor(workout) {
  return workout.warmup ? [workout.warmup, ...workout.exercises] : workout.exercises;
}

function recentWeight(exercise) {
  for (const session of data.history) {
    const entry = session.exercises.find((item) => item.exercise === exercise && item.weight !== null);
    if (entry) return entry;
  }
  return null;
}

function blankEntry(step) {
  return {
    sets: Array(step.sets).fill(false),
    weight: "",
    unit: recentWeight(step.exercise)?.unit ?? data.unit,
    note: "",
    restSeconds: 60,
    restEndsAt: 0,
  };
}

function entryFor(context) {
  const { workout, step } = context;
  return data.drafts[workout.id]?.entries[step.exercise] ?? blankEntry(step);
}

function draftFor(workout, firstStep) {
  return data.drafts[workout.id] ?? save((latest) => {
    latest.drafts[workout.id] ??= newDraft(firstStep.exercise);
    return latest.drafts[workout.id];
  });
}

function editDraft(change) {
  const context = active;
  const updated = save((latest) => {
    const draft = latest.drafts[context.workout.id];
    if (draft?.id !== context.id) return false;
    draft.updatedAt = Date.now();
    const entry = draft.entries[context.step.exercise] ??= blankEntry(context.step);
    change(draft, entry, latest);
    return true;
  });
  if (!updated) location.hash = "#workouts";
  return updated;
}

function imageFor(exercise, key) {
  const artKey = exercise.illustration ?? key;
  const art = EXERCISES[artKey].art;
  if (!art) return "";
  return `
    <figure class="exercise-art">
      <img src="./assets/exercises/${artKey}.webp" width="960" height="448" alt="${html(art.alt)}">
      <figcaption><span>Start</span><span>${html(art.finish ?? "Finish")}</span></figcaption>
    </figure>
    <a class="art-review" href="#safety">${icon("shield", 15)} Illustration pending physiotherapist review</a>`;
}

function setControls(step, entry) {
  return `<fieldset class="set-control">
    <legend class="sr-only">${step.sets === 1 ? "Activity completion" : "Completed sets"}</legend>
    <div class="set-checks">
      ${Array.from({ length: step.sets }, (_, i) => `
        <label class="set-check">
          <input type="checkbox" data-set="${i}" ${entry.sets[i] ? "checked" : ""}>
          <span class="checkmark">${icon("check", 16)}</span>
          <span>${step.sets === 1 ? "Mark complete" : `Set ${i + 1}`}</span>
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

function restTimer(entry) {
  return `
    <div class="timer-box">
      <div class="timer-heading">
        <span class="section-icon">${icon("timer", 20)}</span>
        <strong>Rest timer</strong>
        <span role="timer" class="timer-time" id="timer-time" aria-live="off"></span>
      </div>
      <div class="timer-actions">
        <select id="rest-length" aria-label="Rest duration">
          <option ${entry.restSeconds === 60 ? "selected" : ""} value="60">60 sec</option>
          <option ${entry.restSeconds === 90 ? "selected" : ""} value="90">90 sec</option>
        </select>
        <button class="button secondary" type="button" data-action="timer-start">Start</button>
        <button class="plain-button" type="button" data-action="timer-reset">Reset</button>
      </div>
      <p class="small-text muted" id="rest-done" hidden>Rest finished</p>
    </div>`;
}

function renderExercise(context) {
  const { workout, step, index } = context;
  const entry = entryFor(context);
  const exercise = EXERCISES[step.exercise];
  const warmingUp = Boolean(workout.warmup && index === 0);
  const number = index + (workout.warmup ? 0 : 1);
  const total = workout.exercises.length;
  const last = number === total && !warmingUp;
  const format = step.sets === 1 ? step.target : `${step.sets} sets · ${step.target}`;
  const image = imageFor(exercise, step.exercise);
  return `
    <article class="exercise-page">
      <a class="back-link" href="#workouts">${icon("back", 19)} Workouts</a>
      <div class="exercise-heading">
        <p class="exercise-day"><span class="section-icon">${icon(workout.icon, 18)}</span> ${workout.day} · ${workout.name}</p>
        <h1 id="title" tabindex="-1">${exercise.name}</h1>
        <div class="exercise-indicator">
          <span id="exercise-position">${warmingUp ? "Warm-up" : `Exercise ${number} of ${total}`}</span>
          <progress value="${number}" max="${total}" aria-labelledby="exercise-position"></progress>
        </div>
      </div>
      <div class="exercise-grid" data-swipe>
        <div class="exercise-guide">
          ${image || `<div class="activity-visual" aria-hidden="true">
            ${icon(["easy-walk", "brisk-walk", "incline-walk"].includes(step.exercise) ? "walk" : "wind", 50)}
            <span>${html(step.target)}</span>
          </div>`}
          <section class="surface content-card instructions">
            <h2>How to do it</h2>
            <ol>${exercise.instructions.map((line) => `<li>${html(line)}</li>`).join("")}</ol>
            <div class="form-tip">
              ${icon("shield", 20)}
              <div><h3>Form tip</h3><p>${html(exercise.tip)}</p></div>
            </div>
          </section>
        </div>
        <section class="surface content-card exercise-log" aria-labelledby="log-title">
          <div class="card-heading">
            <h2 id="log-title">${step.sets === 1 ? "Activity" : "Your sets"}</h2>
            <span class="section-icon">${icon(step.sets === 1 ? "clock" : "dumbbell", 20)}</span>
          </div>
          <p class="exercise-target">${html(format)}</p>
          ${setControls(step, entry)}
          ${exercise.weight ? weightInputs(entry, recentWeight(step.exercise)) : ""}
          ${restTimer(entry)}
          <details class="exercise-note" ${entry.note ? "open" : ""}>
            <summary>${icon("note", 19)} Add a note</summary>
            <label class="sr-only" for="exercise-note">Exercise note</label>
            <textarea id="exercise-note" maxlength="${NOTE_LIMIT}" rows="3" placeholder="How did it feel?">${html(entry.note)}</textarea>
          </details>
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

function render(focus = false) {
  clearInterval(timerInterval);
  announcedTimer = null;
  swipe = null;
  active = null;
  currentDay = localDay();
  syncData();
  const [route, id] = location.hash.slice(1).split("/");
  const workout = route === "workout" ? definitions.get(id) : null;
  const session = route === "complete" ? data.history.find((item) => item.id === id) : null;
  const tab = route === "progress" ? "progress" : "workouts";

  if (workout) {
    const steps = stepsFor(workout);
    const draft = draftFor(workout, steps[0]);
    const index = Math.max(0, steps.findIndex((step) => step.exercise === draft.step));
    active = { workout, steps, index, step: steps[index], id: draft.id };
    main.innerHTML = renderExercise(active);
    updateTimer();
    timerInterval = window.setInterval(updateTimer, 250);
    weightIsValid();
  } else if (session) {
    main.innerHTML = renderCompletion(session);
  } else if (route === "progress") {
    main.innerHTML = renderProgress(data, chartExercise);
  } else if (route === "safety") {
    main.innerHTML = renderSafety();
  } else {
    main.innerHTML = renderHome(data);
  }

  for (const link of document.querySelectorAll("[data-tab]")) {
    const selected = link.dataset.tab === tab;
    link.classList.toggle("active", selected);
    if (selected && (route === tab || !route)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const title = main.querySelector("h1");
  document.title = route && route !== "workouts" ? `${title.textContent} · My Workout` : "My Workout";
  if (focus) {
    window.scrollTo(0, 0);
    title.focus({ preventScroll: true });
  }
}

function updateTimer() {
  if (!active) return;
  const { restSeconds, restEndsAt } = entryFor(active);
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

function moveStep(direction) {
  const next = active.steps[active.index + direction];
  if (!next || (direction > 0 && !weightIsValid(true))) return;
  if (editDraft((draft) => { draft.step = next.exercise; })) render(true);
}

function finishWorkout() {
  if (!weightIsValid(true)) return;
  const context = active;
  const draft = data.drafts[context.workout.id];
  const invalid = context.steps.find((step) => EXERCISES[step.exercise].weight
    && Number.isNaN(parseWeight(draft.entries[step.exercise]?.weight ?? "")));
  if (invalid) {
    if (editDraft((item) => { item.step = invalid.exercise; })) {
      render(true);
      weightIsValid(true);
    }
    return;
  }

  const id = save((latest) => {
    if (latest.history.some((session) => session.id === context.id)) return context.id;
    const current = latest.drafts[context.workout.id];
    if (current?.id !== context.id) return null;
    const exercises = context.steps.map((step) => {
      const entry = current.entries[step.exercise] ?? blankEntry(step);
      const definition = EXERCISES[step.exercise];
      const weight = definition.weight ? parseWeight(entry.weight) : null;
      return {
        exercise: step.exercise,
        name: definition.name,
        target: step.target,
        sets: Array.from({ length: step.sets }, (_, index) => Boolean(entry.sets[index])),
        unit: entry.unit,
        weight: Number.isNaN(weight) ? null : weight,
        note: entry.note,
      };
    });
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
    persist(mergeBackups(data, imported));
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

main.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  switch (button.dataset.action) {
    case "next": moveStep(1); break;
    case "previous": moveStep(-1); break;
    case "finish": finishWorkout(); break;
    case "timer-start":
      if (editDraft((_, entry) => { entry.restEndsAt = Date.now() + entry.restSeconds * 1000; })) {
        announce("Rest timer started.");
        updateTimer();
      }
      break;
    case "timer-reset":
      if (editDraft((_, entry) => { entry.restEndsAt = 0; })) {
        announce("Rest timer reset.");
        updateTimer();
        main.querySelector('[data-action="timer-start"]').focus();
      }
      break;
    case "export": exportBackup(); break;
    case "import": main.querySelector("#backup-file").click(); break;
  }
});

main.addEventListener("input", (event) => {
  const field = event.target;
  if (field.id === "weight") {
    editDraft((_, entry) => { entry.weight = field.value; });
    weightIsValid();
  } else if (field.id === "exercise-note") {
    editDraft((_, entry) => { entry.note = field.value; });
  } else if (field.id === "session-note") {
    const id = location.hash.split("/")[1];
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
      const sets = Array.from({ length: active.step.sets }, (_, index) => Boolean(entry.sets[index]));
      sets[Number(field.dataset.set)] = field.checked;
      entry.sets = sets;
    });
  } else if (field.id === "weight-unit") {
    editDraft((_, entry, latest) => { entry.unit = latest.unit = field.value; });
  } else if (field.id === "rest-length") {
    editDraft((_, entry) => {
      entry.restSeconds = Number(field.value);
      entry.restEndsAt = 0;
    });
    updateTimer();
  } else if (field.id === "chart-exercise") {
    chartExercise = field.value;
    changeChart(data.history, chartExercise);
  } else if (field.id === "backup-file") {
    importBackup(field.files[0]);
    field.value = "";
  }
});

main.addEventListener("touchstart", (event) => {
  swipe = null;
  if (!active || event.touches.length !== 1 || !event.target.closest("[data-swipe]")
    || event.target.closest("a, button, input, label, select, textarea, summary")) return;
  const touch = event.touches[0];
  if (touch.clientX < 24 || touch.clientX > window.innerWidth - 24) return;
  swipe = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
}, { passive: true });

main.addEventListener("touchcancel", () => { swipe = null; }, { passive: true });
main.addEventListener("touchend", (event) => {
  if (!active || !swipe) return;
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
  if (event.key !== STORAGE_KEY) return;
  syncData();
  if (!active && location.hash.split("/")[0] !== "#complete") render();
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
    const checkWaiting = () => {
      updateBanner.hidden = !(registration.waiting && navigator.serviceWorker.controller);
    };
    checkWaiting();
    registration.addEventListener("updatefound", () => {
      registration.installing?.addEventListener("statechange", checkWaiting);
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
