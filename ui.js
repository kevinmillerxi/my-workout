import { WORKOUTS } from "./program.js";
import { dayDate, localDay, weekOf } from "./storage.js";
import { resolveSteps } from "./training.js";

const symbols = {
  dumbbell: '<path d="M6 5h3v14H6zM15 5h3v14h-3zM2.5 8H6v8H2.5zM18 8h3.5v8H18zM9 12h6"/>',
  pulse: '<path d="M2.5 12h4l3-7 4.5 14 3-7h4.5"/>',
  wind: '<path d="M3 8h12a2.5 2.5 0 1 0-2.5-2.5M2 12h17a2.5 2.5 0 1 1-2.5 2.5M4 16h6a2.5 2.5 0 1 1-2.5 2.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  arrow: '<path d="M4.5 12h14m-5.5-5.5 5.5 5.5-5.5 5.5"/>',
  back: '<path d="M19.5 12h-14M11 6.5 5.5 12l5.5 5.5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  shield: '<path d="M12 22c4-2 8-5.2 8-10V6l-8-3-8 3v6c0 4.8 4 8 8 10Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M7.5 3v4m9-4v4M3.5 10h17m-13 5h2m5 0h2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6M18.5 5.5l1.5-1.5"/>',
  note: '<path d="M12 20H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v7l-8 8Zm0 0v-6a2 2 0 0 1 2-2h6M8 8h8"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  upload: '<path d="M12 15V3M8 7l4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  chart: '<path d="M4 4v15h16M8 13l4-4 3 2 5-5"/>',
  walk: '<circle cx="13.5" cy="4.5" r="2"/><path d="m4 12 3-2 3-2 3 2 2 4 4 1m-7-6-2 6-5 5m5-5 4 1.5 2 4.5"/>',
};

export function icon(name, size = 22) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`;
}

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const html = (value) => String(value).replace(/[&<>"']/g, (char) => entities[char]);

const month = new Intl.DateTimeFormat("en", { month: "short" });
const fullDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });
const shortDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const amount = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });
export const formatDay = (day) => fullDay.format(dayDate(day));
export const formatShortDay = (day) => shortDay.format(dayDate(day));
export const formatWeight = (weight) => amount.format(weight);

export function weekLabel(start) {
  const first = dayDate(start);
  const last = dayDate(start);
  last.setDate(last.getDate() + 6);

  if (first.getFullYear() !== last.getFullYear()) {
    return `${fullDay.format(first)} – ${fullDay.format(last)}`;
  }
  if (first.getMonth() !== last.getMonth()) {
    return `${shortDay.format(first)} – ${shortDay.format(last)}`;
  }
  return `${month.format(first)} ${first.getDate()}–${last.getDate()}`;
}

export function completionByWeek(history) {
  const weeks = new Map();
  for (const session of history) {
    if (!WORKOUTS.some((workout) => workout.id === session.workout)) continue;
    const week = weekOf(session.day);
    if (!weeks.has(week)) weeks.set(week, new Set());
    weeks.get(week).add(session.workout);
  }
  return weeks;
}

export function weekCard(start, completed) {
  const total = WORKOUTS.length;
  return `
    <section class="surface week-card" aria-labelledby="week-title">
      <div class="card-heading">
        <h2 id="week-title">This week</h2>
        <span class="section-icon">${icon("calendar", 19)}</span>
      </div>
      <p class="muted week-range">${html(weekLabel(start))}</p>
      <div class="week-summary">
        <svg class="week-ring" viewBox="0 0 64 64" aria-hidden="true">
          <circle class="ring-track" cx="32" cy="32" r="27"/>
          <circle class="ring-value" cx="32" cy="32" r="27" pathLength="100"
            stroke-dasharray="${completed.size ? completed.size / total * 100 : 0} 100"/>
          <text x="32" y="33" text-anchor="middle" dominant-baseline="middle">${completed.size}/${total}</text>
        </svg>
        <div><strong>${completed.size} of ${total} workouts</strong><p class="muted">completed this week</p></div>
      </div>
      <div class="week-days">
        ${WORKOUTS.map(({ id, day }) => `
          <div class="week-day ${completed.has(id) ? "checked" : ""}">
            <span aria-hidden="true">${day.slice(0, 3)}</span>
            <span class="week-dot" aria-hidden="true">${completed.has(id) ? icon("check", 15) : "<i></i>"}</span>
            <span class="sr-only">${day} ${completed.has(id) ? "completed" : "to do"}</span>
          </div>`).join("")}
      </div>
    </section>`;
}

export function renderHome(data) {
  const today = new Date().getDay();
  const week = weekOf(localDay());
  const completed = completionByWeek(data.history).get(week) ?? new Set();
  const todaysWorkout = WORKOUTS.find((workout) => workout.weekday === today);
  const latestDraft = WORKOUTS.filter((workout) => data.drafts[workout.id])
    .sort((a, b) => data.drafts[b.id].updatedAt - data.drafts[a.id].updatedAt)[0];
  const firstIncomplete = WORKOUTS.find((workout) => !completed.has(workout.id) && workout.weekday > today)
    ?? WORKOUTS.find((workout) => !completed.has(workout.id));
  const next = todaysWorkout && !completed.has(todaysWorkout.id) ? todaysWorkout
    : latestDraft ?? firstIncomplete ?? todaysWorkout ?? WORKOUTS[0];
  const starter = { ...data.preferences, program: "full-body", entries: {} };

  return `
    <section class="hero" aria-labelledby="title">
      <img class="hero-photo" src="./assets/hero.webp" width="1000" height="667" alt="" fetchpriority="high">
      <div class="hero-copy">
        <h1 id="title" tabindex="-1">Your workout<br>week</h1>
        <p>Build strength, improve balance, and move at your own pace.</p>
        <a class="button primary hero-action" href="#workout/${next.id}">
          ${data.drafts[next.id] ? "Resume" : "Start"} ${next.day} workout ${icon("arrow", 19)}
        </a>
      </div>
    </section>
    <div class="home-grid">
      <section class="workout-plan" aria-labelledby="plan-title">
        <div class="plan-heading">
          <h2 id="plan-title">Workout plan</h2>
          <span class="muted">Monday–Friday</span>
        </div>
        <ul class="workout-list">
          ${WORKOUTS.map((workout) => {
            const active = workout.weekday === today;
            const done = completed.has(workout.id);
            const count = resolveSteps(workout, starter, data).filter((step) => !step.skipped && !step.warmup).length;
            return `<li>
              <a class="workout-card ${active ? "current" : ""}" href="#workout/${workout.id}">
                <span class="workout-icon tone-${workout.tone}">${icon(workout.icon, 24)}</span>
                <span class="workout-card-text">
                  <span class="workout-day">${workout.day}${active ? '<span class="tag">Today</span>' : ""}</span>
                  <strong>${workout.name}</strong>
                </span>
                <span class="workout-card-meta">
                  ${data.drafts[workout.id] ? "In progress" : `${count} exercises`}
                </span>
                ${done ? `<span class="workout-done">${icon("check", 20)}<span class="sr-only">Completed this week</span></span>`
                  : `<span class="workout-chevron">${icon("chevron", 18)}</span>`}
              </a>
            </li>`;
          }).join("")}
        </ul>
        <p class="muted small-text weekend-plan">Saturday optional recreation · Sunday recovery</p>
      </section>
      ${weekCard(week, completed)}
      <aside class="safety-card surface" aria-labelledby="quick-safety">
        <div class="card-heading">
          <h2 id="quick-safety">Exercise safety</h2>
          <span class="section-icon">${icon("shield", 21)}</span>
        </div>
        <p class="muted">Have a physiotherapist experienced in osteoporosis review the plan before you begin.</p>
        <a class="text-link" href="#safety">Read safety guidance ${icon("arrow", 18)}</a>
        <a class="text-link settings-link" href="#exercise-settings">Exercise settings ${icon("arrow", 18)}</a>
      </aside>
    </div>
    <footer class="footer-note">${icon("shield", 17)} Workout data is stored on this device.</footer>`;
}

export function renderSafety() {
  return `
    <div class="narrow-page">
      <a class="back-link" href="#workouts">${icon("back", 19)} Workouts</a>
      <div class="page-heading">
        <h1 id="title" tabindex="-1">Exercise safety</h1>
        <p class="muted">Precautions for exercising with osteoporosis.</p>
      </div>
      <section class="surface content-card">
        <h2>Review the plan with a physiotherapist</h2>
        <p>Ask a physiotherapist experienced in osteoporosis to review the program and illustrations before you begin. Have your care team consider bone-density results, fracture history, postoperative restrictions, and whether your calcium levels are stable. Follow their individualized advice.</p>
        <p>Heavy training and the standing spinal extensor exercise need specific approval. Use only the movements, loads, and level of supervision your professional has approved.</p>
      </section>
      <section class="surface content-card safety-list">
        <h2>During your workout</h2>
        <ul>
          <li>Keep your spine neutral. Avoid loaded spinal flexion, forceful twisting, crunches, and sit-ups.</li>
          <li>Move slowly and with control. Avoid jerking or swinging weights.</li>
          <li>Use a fixed rail, sturdy counter, or other stable support for balance exercises.</li>
          <li>Start with manageable resistance and fewer sets if needed. Increase one training variable at a time and leave several good reps in reserve.</li>
          <li>Rest 60–90 seconds for light sets, 90–120 for moderate sets, and 120–180 for approved heavy sets. Take longer when you need it and allow recovery between resistance days.</li>
          <li>Breathe throughout resistance exercises. Exhale during the effort and finish before fatigue changes your form.</li>
          <li>On the leg press, stop lowering the platform before your pelvis rolls or your lower back rounds.</li>
          <li>For step-ups, use a low, sturdy platform and keep a hand on a fixed support.</li>
          <li>For the Pallof press, keep your hips and shoulders facing forward and resist the cable’s pull without twisting.</li>
          <li>Stop if you feel sharp pain, dizziness, or unusual discomfort.</li>
        </ul>
      </section>
      <section class="surface content-card">
        <h2>Further reading</h2>
        <ul class="reading-links">
          <li><a href="https://www.mayoclinic.org/diseases-conditions/osteoporosis/in-depth/osteoporosis/art-20044989">Mayo Clinic exercise guidance</a></li>
          <li><a href="https://theros.org.uk/information-and-support/exercise/exercise-for-bones/">Royal Osteoporosis Society exercises for bones</a></li>
          <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10610956/">Osteoporosis Canada clinical practice guideline</a></li>
          <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5112023/">Too Fit To Fracture exercise recommendations</a></li>
        </ul>
      </section>
    </div>`;
}
