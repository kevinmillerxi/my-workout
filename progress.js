import { EXERCISES, MUSCLES, WORKOUTS } from "./program.js";
import { dayDate, localDay, RATINGS, weekOf } from "./storage.js";
import { MODES, volumeByWeek } from "./training.js";
import {
  completionByWeek, formatDay, formatShortDay, formatWeight, html, icon, weekCard, weekLabel,
} from "./ui.js";

function trainingByExercise(history) {
  const result = new Map();
  for (const session of [...history].reverse()) {
    for (const entry of session.exercises) {
      if (entry.weight === null && !entry.reps.some(Boolean) && !entry.rating && !entry.pain) continue;
      if (!result.has(entry.exercise)) result.set(entry.exercise, []);
      result.get(entry.exercise).push({ ...entry, day: session.day });
    }
  }
  return result;
}

function chart(points) {
  const logged = points.slice(-12);
  const entries = points.filter((entry) => entry.weight !== null).slice(-12);
  const log = loggedEntries(logged);
  if (!entries.length) return log;
  const recent = entries.at(-1);
  const unit = recent.unit;
  const values = entries.map((entry) => {
    if (entry.unit === unit) return entry.weight;
    return entry.weight * (unit === "kg" ? 0.45359237 : 1 / 0.45359237);
  });

  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = Math.max((max - min) * 0.15, max * 0.04, 1);
  const low = Math.max(0, Math.floor(min - padding));
  const high = Math.ceil(max + padding);
  const x = (index) => values.length === 1 ? 205 : 58 + index * 282 / (values.length - 1);
  const y = (value) => 136 - ((value - low) / (high - low)) * 114;
  const ticks = [high, (low + high) / 2, low];
  const last = entries.length - 1;
  const labels = [...new Set([0, Math.floor(last / 2), last])];
  const coordinates = values.map((value, index) => `${x(index)},${y(value)}`).join(" ");

  return `
    <figure class="chart-area">
      <figcaption>
        <span class="latest-weight">${formatWeight(recent.weight)} <span>${unit}</span></span>
        <span class="muted">Last logged ${html(formatShortDay(recent.day))}</span>
      </figcaption>
      <svg class="weight-chart" viewBox="0 0 366 169" aria-hidden="true">
        ${ticks.map((value) => `
          <line x1="58" x2="340" y1="${y(value)}" y2="${y(value)}"/>
          <text x="49" y="${y(value) + 4}" text-anchor="end">${formatWeight(value)}</text>`).join("")}
        ${values.length > 1 ? `
          <polygon class="chart-fill" points="${x(0)},136 ${coordinates} ${x(values.length - 1)},136"/>
          <polyline points="${coordinates}"/>
        ` : ""}
        ${values.map((value, index) => `<circle cx="${x(index)}" cy="${y(value)}" r="4"/>`).join("")}
        ${labels.map((index) => `
          <text x="${x(index)}" y="157" text-anchor="${entries.length === 1 ? "middle" : index === 0 ? "start" : index === entries.length - 1 ? "end" : "middle"}">${html(formatShortDay(entries[index].day))}</text>`).join("")}
      </svg>
    </figure>${log}`;
}

function loggedEntries(entries) {
  return `<details class="data-details">
    <summary>View exercise history</summary>
    <ul class="line-list">
      ${[...entries].reverse().map((entry) => `
        <li><div><time datetime="${entry.day}">${html(formatDay(entry.day))}</time>
        ${entry.reps.some(Boolean) ? `<p class="muted small-text">${repLog(entry)}</p>` : ""}
        ${entry.rating || entry.pain ? `<p class="muted small-text">${feedbackLog(entry)}</p>` : ""}</div>
        ${entry.weight !== null ? `<strong>${formatWeight(entry.weight)} ${entry.unit}</strong>` : ""}</li>`).join("")}
    </ul>
  </details>`;
}

function exerciseSelect(history, selected) {
  const exercises = trainingByExercise(history);
  if (!exercises.size) {
    return `<div class="empty-state">
      <span class="section-icon">${icon("chart", 22)}</span>
      <p>Log a weight, reps, or feedback and finish the workout to see it here.</p>
    </div>`;
  }
  const choices = [...exercises.keys()].sort((a, b) => exerciseName(a).localeCompare(exerciseName(b)));
  const current = exercises.has(selected) ? selected : choices[0];

  function exerciseName(id) {
    return EXERCISES[id]?.name ?? exercises.get(id).at(-1).name;
  }

  return `
    <label class="field-label" for="chart-exercise">Exercise</label>
    <select id="chart-exercise">
      ${choices.map((id) => `<option value="${html(id)}" ${id === current ? "selected" : ""}>${html(exerciseName(id))}</option>`).join("")}
    </select>
    <div id="chart-panel">${chart(exercises.get(current))}</div>`;
}

export function changeChart(history, selected) {
  const points = trainingByExercise(history).get(selected);
  if (points) document.querySelector("#chart-panel").innerHTML = chart(points);
}

function volumeTable(groups) {
  const rows = Object.entries(MUSCLES).filter(([id]) => groups?.[id]);
  if (!rows.length) return '<p class="muted small-text">Logged resistance sets for this week will appear here.</p>';
  return `<table class="volume-table">
    <caption class="sr-only">Logged working sets by muscle group</caption>
    <thead><tr><th scope="col">Muscle group</th><th scope="col">Direct</th><th scope="col">Indirect</th></tr></thead>
    <tbody>${rows.map(([id, label]) => `<tr>
      <th scope="row">${label}</th><td>${groups[id].direct}</td><td>${groups[id].indirect}</td>
    </tr>`).join("")}</tbody>
  </table>`;
}

export function changeVolume(history, week) {
  document.querySelector("#volume-panel").innerHTML = volumeTable(volumeByWeek(history).get(week));
}

function weeklyVolume(history, current, selected) {
  const weeks = volumeByWeek(history);
  const choices = [current, ...[...weeks.keys()].filter((week) => week !== current).sort().reverse()];
  const week = choices.includes(selected) ? selected : current;
  return `
    <label class="field-label" for="volume-week">Week</label>
    <select id="volume-week">${choices.map((date) => `
      <option value="${date}" ${date === week ? "selected" : ""}>${date === current ? "This week" : `Week of ${html(formatDay(date))}`}</option>
    `).join("")}</select>
    <div id="volume-panel">${volumeTable(weeks.get(week))}</div>
    <p class="muted small-text">Each logged working set counts once in Direct. Indirect shows assistance from compound movements and is tracked separately.</p>`;
}

function repLog(entry) {
  const reps = entry.sets.map((_, index) => entry.reps[index] ?? "–").join(" / ");
  return `Reps by set ${reps}`;
}

function feedbackLog(entry) {
  return [RATINGS[entry.rating], entry.pain ? "Pain or unusual symptoms" : ""].filter(Boolean).join(" · ");
}

function weeklyHistory(weeks, current) {
  const recent = Array.from({ length: 4 }, (_, index) => {
    const date = dayDate(current);
    date.setDate(date.getDate() - index * 7);
    return localDay(date);
  });
  const earlier = [...weeks.keys()].filter((week) => week < recent.at(-1)).sort().reverse();
  const rows = (dates) => `<ul class="line-list">${dates.map((week) => `
    <li><time datetime="${week}">${html(weekLabel(week))}${week.slice(0, 4) !== current.slice(0, 4) ? ` · ${week.slice(0, 4)}` : ""}</time>
      <strong>${weeks.get(week)?.size ?? 0}/${WORKOUTS.length}</strong></li>`).join("")}</ul>`;

  return rows(recent) + (earlier.length
    ? `<details class="data-details"><summary>Earlier weeks</summary>${rows(earlier)}</details>` : "");
}

function sessionLog(history) {
  if (!history.length) return '<p class="muted">Your completed workouts will appear here.</p>';

  return history.map((session) => `
    <details class="session-item">
      <summary><strong>${html(session.name)}</strong><time datetime="${session.day}">${html(formatDay(session.day))}</time></summary>
      ${session.note ? `<p class="session-note">${html(session.note)}</p>` : ""}
      <ul class="session-exercises">
        ${session.exercises.map((entry) => `
          <li>
            <div class="session-exercise-row">
              <strong>${html(entry.name)}</strong>
              <span>${entry.sets.filter(Boolean).length}/${entry.sets.length} logged${entry.weight !== null ? ` · ${formatWeight(entry.weight)} ${entry.unit}` : ""}</span>
            </div>
            <p class="muted small-text log-prescription">${html(entry.target)}${entry.prescription?.intensity ? ` · ${MODES[entry.prescription.intensity].label}` : ""}</p>
            ${entry.reps.some(Boolean) ? `<p class="muted small-text">${repLog(entry)}</p>` : ""}
            ${entry.rating || entry.pain ? `<p class="small-text">${feedbackLog(entry)}</p>` : ""}
            ${entry.note ? `<p class="session-note">${html(entry.note)}</p>` : ""}
          </li>`).join("")}
      </ul>
    </details>`).join("");
}

export function renderProgress(data, selected, volumeWeek) {
  const current = weekOf(localDay());
  const weeks = completionByWeek(data.history);
  return `
    <header class="page-heading">
      <h1 id="title" tabindex="-1">Progress</h1>
      <p class="muted">Review completed workouts, training weights, and reps.</p>
    </header>
    <div class="progress-grid">
      <div class="progress-column">
        <section class="surface content-card">
          <div class="card-heading"><h2>Strength progress</h2><span class="section-icon">${icon("chart", 21)}</span></div>
          ${exerciseSelect(data.history, selected)}
        </section>
        <section class="surface content-card">
          <h2>Workout log</h2>
          ${sessionLog(data.history)}
        </section>
      </div>
      <div class="progress-column">
        ${weekCard(current, weeks.get(current) ?? new Set())}
        <section class="surface content-card">
          <h2>Weekly working sets</h2>
          ${weeklyVolume(data.history, current, volumeWeek)}
        </section>
        <section class="surface content-card">
          <h2>Weekly history</h2>
          ${weeklyHistory(weeks, current)}
        </section>
        <section class="surface content-card">
          <h2>Workout backup</h2>
          <p class="muted">Export a copy to Files or import a My Workout backup to merge it with this device’s history.</p>
          <div class="backup-actions">
            <button class="button secondary" type="button" data-action="export">${icon("download", 19)} Export</button>
            <button class="button secondary" type="button" data-action="import">${icon("upload", 19)} Import</button>
            <input id="backup-file" type="file" accept=".json,application/json" hidden>
          </div>
          <p id="backup-status" class="backup-status" role="status" hidden></p>
        </section>
      </div>
    </div>`;
}
