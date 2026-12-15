import { EXERCISES, PACE_CONTROLLED, STRENGTH } from "./program.js";
import { RATINGS } from "./storage.js";
import { formatWeight, html, icon } from "./ui.js";
import {
  CARDIO, MODES, exercisePreference, presetFor, progression, restSecondsFor, selectedIntensity, substitutionChoices,
} from "./training.js";

const check = (value) => value ? "checked" : "";
const select = (value) => value ? "selected" : "";

function back(href, text) {
  return `<a class="back-link" href="${href}">${icon("back", 19)} ${text}</a>`;
}

function segment(choices, action, selected, { disabled = () => false, label } = {}) {
  return `<div class="training-segments" role="group" aria-label="${label}">
    ${Object.entries(choices).map(([key, text]) => `
      <button type="button" class="button ${selected === key ? "primary" : "secondary"}"
        data-action="${action}" data-choice="${key}" aria-pressed="${selected === key}"
        ${disabled(key) ? "disabled" : ""}>${text}</button>`).join("")}
  </div>`;
}

const modeLabels = Object.fromEntries(Object.entries(MODES).map(([key, mode]) => [key, mode.label]));
const strengthDay = (workout) => workout.exercises.some((step) => STRENGTH[step.exercise]);
const hasCardio = (workout) => workout.exercises.some((step) => PACE_CONTROLLED.includes(step.exercise));
const hasHeavy = (workout) => workout.exercises.some((step) => STRENGTH[step.exercise]?.heavy);

function heavyApproval(data) {
  return `<details class="data-details clearance-details">
    <summary>Heavy mode approval</summary>
    <p class="muted small-text">Use Heavy only on the movements and loads approved for you, with any supervision your professional recommends.</p>
    <label class="training-check">
      <input type="checkbox" id="heavy-approved" ${check(data.preferences.heavyApproved)}>
      <span>A qualified professional familiar with my osteoporosis has approved heavier resistance training for me.</span>
    </label>
  </details>`;
}

function reducedVolume(value) {
  return `<label class="training-check">
      <input type="checkbox" id="reduced-volume" ${check(value)}>
      <span>Start with one fewer working set per resistance exercise</span>
    </label>`;
}

function paceChoices(action, pace) {
  return segment(CARDIO, action, pace, { label: "Cardio pace" });
}

function intensityChoices(action, mode, workout, data) {
  return segment(modeLabels, action, mode, {
    label: "Training intensity",
    disabled: (key) => key === "heavy" && (!data.preferences.heavyApproved || !hasHeavy(workout)),
  });
}

function modeDetails(mode, restSeconds = MODES[mode].seconds) {
  const preset = MODES[mode];
  const resistance = { light: "Light resistance", moderate: "Moderately challenging resistance", heavy: "Challenging, controlled resistance" };
  const rest = restSeconds === preset.seconds ? preset.rest.join("–") : restSeconds;
  return `${resistance[mode]} · ${preset.reserve.join("–")} reps in reserve · ${rest} sec rest`;
}

export function renderStart(workout, data) {
  const strength = strengthDay(workout);
  const canHeavy = hasHeavy(workout) && data.preferences.heavyApproved;
  const mode = selectedIntensity(data.preferences.intensity, canHeavy);
  return `
    <div class="narrow-page">
      ${back("#workouts", "Workouts")}
      <header class="page-heading">
        <p class="muted workout-day">${workout.day}</p>
        <h1 id="title" tabindex="-1">${workout.name}</h1>
        <p class="muted">Warm up with easy movement and lighter practice sets. Finish with cardio at your chosen pace.</p>
      </header>
      <section class="surface content-card start-card">
        ${strength ? `
          ${hasCardio(workout) ? `<h2>Cardio pace</h2>${paceChoices("set-pace", data.preferences.cardio)}` : ""}
          <h2>Choose intensity to start</h2>
          ${intensityChoices("start-intensity", mode, workout, data)}
          <p class="muted small-text">${modeDetails(mode)}. Keep each rep controlled and finish the set with that many good reps left.</p>
          ${reducedVolume(data.preferences.reduced)}
          ${hasHeavy(workout) ? heavyApproval(data) : ""}
        ` : `
          <h2>Choose a cardio pace to start</h2>
          ${paceChoices("start-cardio", data.preferences.cardio)}
          <p class="muted small-text">At an easy pace you can speak comfortably. At a brisk pace you breathe faster and can still talk.</p>
        `}
        ${workout.id === "thursday" && !exercisePreference(data, "spinal-extensor-activation").reviewed
          ? '<p class="muted small-text">Standing spinal extensor activation requires individual review. <a href="#exercise-options/spinal-extensor-activation">Review setting</a></p>' : ""}
        <a class="text-link" href="#exercise-settings">Exercise settings ${icon("arrow", 18)}</a>
      </section>
    </div>`;
}

export function workoutSettings(workout, draft, data) {
  if (draft.program === "legacy") return "";
  const strength = strengthDay(workout);
  const mode = selectedIntensity(draft.intensity, hasHeavy(workout) && data.preferences.heavyApproved);
  return `
    <details id="workout-settings" class="workout-settings">
      <summary>Workout settings <span class="muted">· ${strength ? MODES[mode].label : CARDIO[draft.cardio]}</span></summary>
      <div class="surface content-card training-options">
        ${strength ? `
          <h2>Training intensity</h2>
          ${intensityChoices("set-intensity", mode, workout, data)}
          <p class="muted small-text">Changes apply to lifts you haven’t logged yet. Use Customize exercise to adjust a lift in progress.</p>
          ${reducedVolume(draft.reduced)}
          ${hasHeavy(workout) ? heavyApproval(data) : ""}
        ` : ""}
        ${hasCardio(workout) ? `<h2>Cardio pace</h2>${paceChoices("set-pace", draft.cardio)}` : ""}
      </div>
    </details>`;
}

export function exerciseDose(step, entry) {
  const rest = restSecondsFor(step, entry);
  if (step.intensity) {
    return `<p class="muted small-text exercise-effort">${modeDetails(step.intensity, rest)}</p>`;
  }
  return step.sets > 1 && (entry.restSeconds !== null || step.repMin !== null)
    ? `<p class="muted small-text exercise-effort">Rest about ${rest} sec between sets.</p>` : "";
}

export function cardioCue(step) {
  if (!step.cardio) return null;
  return step.cardio === "easy"
    ? "Walk at an easy pace that lets you speak comfortably throughout."
    : "Ease into a brisk pace. Your breathing picks up, and you can still talk in sentences.";
}

export function repetitionsPanel(step, entry) {
  if (step.repMin === null) return "";
  return `<details class="data-details exercise-reps" ${entry.reps.some(Boolean) ? "open" : ""}>
    <summary>Log repetitions</summary>
    <div class="rep-grid">
      ${Array.from({ length: step.sets }, (_, index) => `
        <label class="field-label">Set ${index + 1}
          <input type="number" min="1" max="100" step="1" inputmode="numeric" data-reps="${index}"
            aria-label="Repetitions for set ${index + 1}" value="${entry.reps[index] ?? ""}" placeholder="Reps">
        </label>`).join("")}
    </div>
  </details>`;
}

export function feedbackPanel(step, entry) {
  if (!STRENGTH[step.exercise]) return "";
  const reserve = MODES[step.intensity]?.reserve[0];
  return `<fieldset class="exercise-feedback">
    <legend class="field-label">How did that feel?</legend>
    <div class="feedback-choices">
      ${Object.entries(RATINGS).map(([key, label]) => `
        <label class="feedback-choice"><input type="radio" name="difficulty" value="${key}"
          ${check(entry.rating === key)}> <span>${label}</span></label>`).join("")}
    </div>
    ${reserve ? `<label class="training-check small-text">
      <input type="checkbox" id="form-ok" ${check(entry.formOk)}>
      <span>I kept good form and could have done at least ${reserve} more reps on each set.</span>
    </label>` : ""}
    <label class="training-check small-text">
      <input type="checkbox" id="exercise-pain" ${check(entry.pain)}>
      <span>Pain or unusual symptoms</span>
    </label>
    <p class="small-text field-error" id="pain-message" ${entry.pain ? "" : "hidden"}>Stop this exercise. Discuss pain or unusual symptoms with your care team before trying again.</p>
  </fieldset>`;
}

export function suggestionText(data, step, entry) {
  const result = progression(data, step, entry);
  if (!result) return "";
  const weight = result.weight === null ? "" : `${formatWeight(result.weight)} ${result.unit}`;
  if (result.action === "reduce") return weight
    ? `Next time, consider less than ${weight} or one fewer working set.`
    : "Next time, consider less resistance or one fewer working set.";
  if (result.action === "keep") {
    if (result.largeIncrement) return `Keep ${weight} until a smaller weight increase is available.`;
    return weight ? `Suggested next weight ${weight}` : "Keep the current resistance and set target.";
  }
  if (result.suggestion !== null) {
    return `Consider ${formatWeight(result.suggestion)} ${result.unit} if your approved range allows it. Keep the same set and rep targets.`;
  }
  return `If approved, consider the smallest practical increase above ${weight}. Keep the same set and rep targets.`;
}

export function renderExerciseSettings(data) {
  const choices = Object.keys(EXERCISES).sort((a, b) => EXERCISES[a].name.localeCompare(EXERCISES[b].name));
  return `<div class="narrow-page">
    ${back("#workouts", "Workouts")}
    <header class="page-heading"><h1 id="title" tabindex="-1">Exercise settings</h1></header>
    <section class="surface content-card exercise-settings-card">
      <label class="field-label" for="exercise-picker">Choose an exercise</label>
      <select id="exercise-picker">
        ${choices.map((key) => {
          const pref = exercisePreference(data, key);
          const status = pref.disabled ? " · Disabled" : EXERCISES[key].requiresReview && !pref.reviewed ? " · Review needed" : "";
          return `<option value="${key}">${html(EXERCISES[key].name)}${status}</option>`;
        }).join("")}
      </select>
      <button type="button" class="button primary" data-action="open-exercise-settings">Customize</button>
      ${heavyApproval(data)}
    </section>
  </div>`;
}

const numberField = (key, label, value, min, max, placeholder) => `
  <label class="field-label">${label}
    <input name="${key}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1"
      value="${value ?? ""}" placeholder="${placeholder}">
  </label>`;

export function renderExerciseOptions(key, workout, data) {
  const exercise = EXERCISES[key];
  const preference = exercisePreference(data, key);
  const template = presetFor(key);
  const choices = substitutionChoices(key);
  const returnTo = workout ? `#workout/${workout.id}` : "#exercise-settings";
  const heavy = data.preferences.heavyApproved && STRENGTH[key]?.heavy;
  const options = (keys) => keys.map((id) => `<option value="${id}" ${select(preference.substitute === id)}>
    ${html(EXERCISES[id].name)}</option>`).join("");
  return `<div class="narrow-page">
    ${back(returnTo, workout ? "Back to workout" : "Exercise settings")}
    <header class="page-heading"><h1 id="title" tabindex="-1">${html(exercise.name)}</h1>
      <p class="muted">Saved changes apply when you repeat this exercise.</p>
    </header>
    <form class="surface content-card exercise-preferences" data-exercise-form="${key}" data-return="${returnTo}">
      ${STRENGTH[key] ? `
        <label class="field-label">Exercise intensity
          <select name="intensity">
            <option value="">Follow workout</option>
            <option value="light" ${select(preference.intensity === "light")}>Light</option>
            <option value="moderate" ${select(preference.intensity === "moderate")}>Moderate</option>
            ${STRENGTH[key].heavy ? `<option value="heavy" ${heavy ? "" : "disabled"} ${select(heavy && preference.intensity === "heavy")}>Heavy</option>` : ""}
          </select>
        </label>
      ` : ""}
      <div class="preference-grid">
        ${numberField("sets", "Sets", preference.sets, 1, STRENGTH[key] ? 5 : 12, template?.sets ?? "Default")}
        ${numberField("restSeconds", "Suggested rest in seconds", preference.restSeconds, 1, 900, "Default")}
        ${template?.repMin ? `
          ${numberField("repMin", "Reps from", preference.repMin, 1, 100, template.repMin)}
          ${numberField("repMax", "Reps to", preference.repMax, 1, 100, template.repMax)}
        ` : ""}
      </div>
      ${exercise.weight ? `
        <div class="preference-grid">
          <label class="field-label">Preferred weight
            <input name="weight" type="text" inputmode="decimal" maxlength="12" value="${preference.weight ?? ""}" placeholder="Optional">
          </label>
          <label class="field-label">Weight unit
            <select name="unit"><option value="lb" ${select(preference.unit === "lb")}>lb</option><option value="kg" ${select(preference.unit === "kg")}>kg</option></select>
          </label>
        </div>
        ${STRENGTH[key] ? `
          <label class="field-label">Apply preferred weight at
            <select name="weightMode">
              <option value="">Use selected intensity</option>
              ${Object.entries(MODES).filter(([mode]) => mode !== "heavy" || STRENGTH[key].heavy)
                .map(([mode, preset]) => `<option value="${mode}" ${select(preference.weightMode === mode)}>${preset.label}</option>`).join("")}
            </select>
          </label>
          <label class="field-label">Smallest available weight increase
            <input name="increment" type="text" inputmode="decimal" maxlength="12" value="${preference.increment ?? ""}" placeholder="Optional">
          </label>` : ""}
      ` : ""}
      ${choices.related.length || choices.other.length ? `
        <label class="field-label">Substitute exercise
          <select name="substitute">
            <option value="">Use this exercise</option>
            ${choices.related.length ? `<optgroup label="Related movements">${options(choices.related)}</optgroup>` : ""}
            ${choices.other.length ? `<optgroup label="Other resistance exercises">${options(choices.other)}</optgroup>` : ""}
          </select>
        </label>
        <p class="muted small-text">Choose a replacement you’ve reviewed with your physiotherapist. It uses its own prescription.</p>
      ` : ""}
      <label class="training-check"><input type="checkbox" name="disabled" ${check(preference.disabled)}> <span>Disable this exercise</span></label>
      ${exercise.requiresReview ? `<label class="training-check"><input type="checkbox" name="reviewed" ${check(preference.reviewed)}>
        <span>My physiotherapist has reviewed and approved this specific movement and setup.</span></label>` : ""}
      <p class="field-error" role="alert" id="preference-error" hidden></p>
      <div class="backup-actions">
        <button class="button primary" type="submit">Save exercise settings</button>
        <button class="button secondary" type="button" data-action="reset-exercise">Restore defaults</button>
      </div>
    </form>
  </div>`;
}

export function renderEmptyWorkout(workout, draft, canFinish) {
  return `<div class="narrow-page">
    ${back("#workouts", "Workouts")}
    <section class="surface content-card">
      <h1 id="title" tabindex="-1">${workout.name}</h1>
      <p class="muted">No scheduled exercises are currently available.</p>
      <div class="backup-actions">
        ${draft && canFinish ? '<button class="button primary" type="button" data-action="finish">Save logged work</button>' : ""}
        <a class="button secondary" href="#exercise-settings">Exercise settings</a>
      </div>
    </section>
  </div>`;
}
