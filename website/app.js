import { replay, parseDraws, methods } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  labels = [
    "Uniform PEAK",
    "Fixed prior",
    "Self-financing",
    "Uncorrected maximum",
  ],
  colors = ["#3e654f", "#80601f", "#82394b", "#4c5f6b"],
  familyNames = ["Bernoulli", "Beta, concentration 8", "Contaminated beta"],
  policyNames = ["Round robin", "Past-distance sampling"],
  signalNames = [
    "Null: all 0.5",
    "Sparse: arm 1 at 0.65",
    "Dense: all 0.6",
    "Weak mixed: 0.55 / 0.45",
  ];
let data,
  fi = 0,
  pi = 0,
  mi = 0,
  current,
  cohort,
  values,
  at = 512,
  custom = false,
  timer = null,
  sampleIndex = 1;
const visible = new Set([0, 1, 2, 3]),
  drafts = new Map();
const motion = matchMedia("(prefers-reduced-motion: reduce)"),
  tabValues = new Map(),
  unavailable = new Set(),
  scaleKey = "sequential-capital-desk:font:v1";
function readStore(key) {
  if (tabValues.has(key)) return tabValues.get(key);
  try {
    return localStorage.getItem(key);
  } catch {
    unavailable.add(key);
    return null;
  }
}
function writeStore(key, value) {
  try {
    localStorage.setItem(key, value);
    tabValues.delete(key);
    unavailable.delete(key);
    return true;
  } catch {
    tabValues.set(key, value);
    unavailable.add(key);
    return false;
  }
}
function storageKind(key) {
  const value = readStore(key);
  return tabValues.has(key)
    ? "tab"
    : unavailable.has(key)
      ? "unavailable"
      : value === null
        ? "none"
        : "browser";
}
function noteMessage() {
  const value = readStore(noteKey()),
    dirty = $("note").value !== (value || "");
  $("note-status").textContent = dirty
    ? "Unsaved note edits. Save or download a copy to keep them."
    : value === null
      ? unavailable.has(noteKey())
        ? "Browser storage is unavailable. Download a copy to keep your note."
        : "No saved note for this context yet."
      : tabValues.has(noteKey())
        ? "Note kept in this tab until you reload or close it. Download a copy to keep it."
        : "Saved note loaded for this context.";
}
function syncMotion() {
  if (motion.matches) stop();
  $("play").hidden = motion.matches;
}
function applyScale(value) {
  const safe = ["1", "1.15", "1.3"].includes(value) ? value : "1";
  $("scale").value = safe;
  document.documentElement.style.setProperty("--font-scale", safe);
}

const pct = (v) => (100 * v).toFixed(2) + "%",
  pp = (v) => (v >= 0 ? "+" : "") + (100 * v).toFixed(2) + " pp";
function traceIsVisible() {
  const r = $("chart").getBoundingClientRect();
  return (
    r.width > 0 &&
    r.height > 0 &&
    r.bottom > 0 &&
    r.top < innerHeight &&
    r.right > 0 &&
    r.left < innerWidth
  );
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "Replay trace";
}
function noteKey() {
  return (
    "sequential-capital-desk:v1:" +
    cohort +
    ":" +
    (custom ? "custom" : sampleIndex)
  );
}
function readSaved() {
  return readStore(noteKey()) || "";
}
function readNote() {
  return drafts.get(noteKey()) ?? readSaved();
}
const indexedStudy = Boolean(document.querySelector('meta[name="capital-catalog"]'));
let studyManifest, retryStudy = load;
const cohortCache = new Map();

async function readStudyAsset(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error(`Evidence HTTP ${response.status}`);
  const bytes = await response.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
  if (hash !== studyManifest[path]) throw Error("Evidence checksum did not match");
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function getCohort(id) {
  if (!indexedStudy) return data.samples.find(sample=>sample.id===id);
  if (!cohortCache.has(id)) {
    const entry = data.sample_index.find(sample=>sample.id===id);
    if (!entry) throw Error("Unknown saved cohort");
    const saved = await readStudyAsset(entry.file);
    if (saved.id!==id || saved.outcomes.length!==16 || saved.arms.length!==16) throw Error("The cohort did not match its index");
    cohortCache.set(id,saved);
    if (cohortCache.size>4) cohortCache.delete(cohortCache.keys().next().value);
  }
  return cohortCache.get(id);
}
async function choose() {
  stop();
  custom = false;
  const c = data.analysis.cohorts.find(
    (c) =>
      c.family === data.analysis.config.families[fi] &&
      c.policy === data.analysis.config.policies[pi] &&
      c.means_label === Object.keys(data.analysis.config.means)[mi],
  );
  cohort = c.id;
  const needsDownload = indexedStudy && !cohortCache.has(cohort);
  if (needsDownload) {
    $("workspace").hidden = true;
    $("status").textContent = "Checking the selected cohort’s saved traces…";
  }
  $("retry").hidden = true;
  let s;
  try {
    s = await getCohort(cohort);
  } catch (error) {
    retryStudy = choose;
    $("status").textContent = "Could not load this cohort: " + error.message;
    $("retry").hidden = false;
    return false;
  }
  $("workspace").hidden = false;
  $("status").textContent = "Verified saved traces for this cohort.";

  const n = sampleIndex;
  $("sample").value = String(n);
  $("sample-status").textContent = "";
  $("custom-status").textContent = "";
  values = s.outcomes[n - 1].map((value, t) => ({
    arm: s.arms[n - 1][t],
    value,
  }));
  current = replay(values);
  at = values.length;
  $("time").max = at;
  $("time").value = at;
  $("note").value = readNote();
  $("note-label").textContent = "Your note for this saved trace";
  noteMessage();
  $("context").textContent =
    `${familyNames[fi]} · ${policyNames[pi]} · ${signalNames[mi]} · preindexed trajectory ${n}/16. Selected by index, not by outcome.`;
  render();
  return true;
}
function buttons(id, names, index, change) {
  $(id).replaceChildren();
  names.forEach((name, i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.setAttribute("aria-pressed", String(index === i));
    b.onclick = async () => {
      change(i);
      setupControls();
      if (await choose()) $(id).querySelectorAll("button")[i].focus({ preventScroll: true });
    };
    $(id).append(b);
  });
}
function setupControls() {
  buttons("families", familyNames, fi, (i) => (fi = i));
  buttons("policies", policyNames, pi, (i) => (pi = i));
  buttons("signals", signalNames, mi, (i) => (mi = i));
}
function render() {
  const point = current.trace[at];
  $("time").value = at;
  $("time-value").textContent = `${at} / ${values.length}`;
  const reached = current.tau
    .map((t, i) => (t !== null && t <= at ? `${labels[i]} at draw ${t}` : null))
    .filter(Boolean);
  $("summary").textContent =
    `Draw ${at}/${values.length}. Arm counts: ${point.counts.join(", ")}. ${reached.length ? "Crossed 20: " + reached.join("; ") + "." : "No process has crossed 20 in this prefix."} The uncorrected maximum is an unsafe comparison, not a valid test.`;
  let maxLog = Math.max(
    2,
    ...current.trace
      .slice(0, at + 1)
      .flatMap((p) =>
        p.e
          .filter((v, i) => visible.has(i))
          .map((v) => Math.log10(Math.max(v, 0.001))),
      ),
  );
  maxLog = Math.ceil(maxLog);
  const W = $("chart").clientWidth < 600 ? 560 : 1040,
    H = 380,
    L = 64,
    R = 24,
    T = 24,
    B = 56,
    X = (t) => L + (t / values.length) * (W - L - R),
    Y = (v) =>
      T +
      ((maxLog - Math.max(-3, Math.log10(Math.max(v, 0.001)))) / (maxLog + 3)) *
        (H - T - B);
  let svg = `<svg style="min-width:calc(${W}px * var(--font-scale))" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evidence capital through draw ${at}. Logarithmic vertical scale. Rejection threshold 20. Rounded current values are in the table below."><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="#f7f9fa"/>`;
  for (let j = 0; j <= 5; j++) {
    const log = -3 + (j * (maxLog + 3)) / 5,
      y = Y(10 ** log);
    svg += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#becbd3"/><text x="${L - 8}" y="${y + 6}" text-anchor="end" font-size="24" fill="#4c5f6b">${log.toFixed(1)}</text>`;
  }
  for (let j = 0; j <= 16; j++) {
    let t = (values.length * j) / 16,
      x = X(t);
    svg += `<line x1="${x}" x2="${x}" y1="${H - B}" y2="${H - B + 6}" stroke="#71838e"/>`;
    if (j % 4 === 0)
      svg += `<text x="${x}" y="${H - B + 32}" text-anchor="middle" font-size="24" fill="#4c5f6b">${Math.round(t)}</text>`;
  }
  svg += `<line x1="${L}" x2="${W - R}" y1="${Y(20)}" y2="${Y(20)}" stroke="#24333d" stroke-dasharray="6 6"/><text x="${W - R}" y="${Y(20) - 8}" text-anchor="end" font-size="24" fill="#24333d">Threshold 20</text><text x="${L}" y="16" font-size="22" fill="#4c5f6b">log10 capital</text>`;
  for (let i = 0; i < 4; i++)
    if (visible.has(i)) {
      const path = current.trace
        .slice(0, at + 1)
        .map(
          (p, j) =>
            (j ? "L" : "M") + X(p.t).toFixed(2) + "," + Y(p.e[i]).toFixed(2),
        )
        .join(" ");
      svg += `<path d="${path}" fill="none" stroke="${colors[i]}" stroke-width="3"${i === 3 ? ' stroke-dasharray="10 5"' : ""}/><circle cx="${X(at)}" cy="${Y(point.e[i])}" r="5" fill="${colors[i]}"/>`;
    }
  $("chart").innerHTML = svg + "</svg>";
  const table = document.createElement("table"),
    caption = document.createElement("caption");
  caption.textContent = "Capital (6 significant digits) and first crossing";
  table.append(caption);
  const header = document.createElement("tr");
  for (const name of ["Method", "Capital", "First crossing ≤ viewed draw"]) {
    const th = document.createElement("th");
    th.textContent = name;
    header.append(th);
  }
  table.append(header);
  labels.forEach((name, i) => {
    const tr = document.createElement("tr");
    for (const text of [
      name,
      point.e[i].toPrecision(6),
      current.tau[i] !== null && current.tau[i] <= at
        ? "Draw " + current.tau[i]
        : "Not yet",
    ]) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.append(td);
    }
    table.append(tr);
  });
  $("values").replaceChildren(table);
}
function aggregate() {
  const a = data.analysis,
    p = a.primary;
  $("finding").textContent =
    `Corrected comparison: self-financing allocation changed detection by ${pp(p.estimate)} across the six sparse-signal cohorts (paired 95% Monte Carlo interval ${pp(p.paired_monte_carlo95[0])} to ${pp(p.paired_monte_carlo95[1])}). It also lost power in some individual cohorts.`;
  $("primary").textContent =
    `Primary comparison: ${pp(p.estimate)} self-financing minus uniform PEAK by 512 draws, across 24,576 independent sparse-signal trajectories. Corrected paired 95% Monte Carlo interval: ${pp(p.paired_monte_carlo95[0])} to ${pp(p.paired_monte_carlo95[1])}.`;
  $("aggregate").replaceChildren();
  for (const c of a.cohorts.filter((c) => c.means_label === "sparse")) {
    const row = document.createElement("div");
    row.className = "aggregate-row";
    const label = document.createElement("p");
    label.textContent =
      familyNames[a.config.families.indexOf(c.family)] +
      " / " +
      policyNames[a.config.policies.indexOf(c.policy)];
    row.append(label);
    const holder = document.createElement("div");
    holder.className = "aggregate-plot";
    holder.tabIndex = 0;
    holder.setAttribute("role", "region");
    holder.setAttribute(
      "aria-label",
      label.textContent + " sparse-signal detection",
    );
    let s =
      '<svg style="min-width:calc(560px * var(--font-scale))" viewBox="0 0 560 140" role="img" aria-label="Sparse-signal detection rates; exact figures are in the complete cohort table">';
    [0, 1, 2].forEach((i, j) => {
      const rate = c.methods[methods[i]].rate,
        y = 20 + j * 40;
      s += `<text x="0" y="${y + 16}" fill="#24333d" font-size="24">${labels[i]}</text><rect x="190" y="${y}" width="${rate * 240}" height="20" fill="${colors[i]}"/><text x="${200 + rate * 240}" y="${y + 17}" fill="#24333d" font-size="24">${pct(rate)}</text>`;
    });
    holder.innerHTML = s + "</svg>";
    row.append(holder);
    $("aggregate").append(row);
  }
  let table =
    "<table><caption>4,096 trajectories per cohort; crossing by draw 512</caption><thead><tr><th>Cohort</th>" +
    labels.map((x) => "<th>" + x + "</th>").join("") +
    "</tr></thead><tbody>";
  for (const c of a.cohorts)
    table +=
      "<tr><th>" +
      c.id +
      "</th>" +
      methods
        .map((m) => {
          const v = c.methods[m];
          return (
            "<td>" +
            v.crossings +
            "/4096 (" +
            pct(v.rate) +
            "); Wilson95% " +
            v.wilson95.map(pct).join("–") +
            "; restricted stop " +
            v.restricted_stop_mean.toFixed(2) +
            "</td>"
          );
        })
        .join("") +
      "</tr>";
  $("cohorts").innerHTML = table + "</tbody></table>";
  $("rational").textContent =
    "Independent rational enumeration checked 4,096 binary null paths for each sampling policy. All three valid terminal capital expectations equal exactly 1; the uncorrected maximum has expectations " +
    data.rational.rational_checks
      .map((x) =>
        (
          Number(x.retrospective_max_expectation.split("/")[0]) /
          Number(x.retrospective_max_expectation.split("/")[1])
        ).toFixed(3),
      )
      .join(" and ") +
    ". Terminal expectation alone is distinct from a crossing probability.";
}
async function load() {
  stop();
  $("workspace").hidden = true;
  $("sample").disabled = true;
  $("aggregate").replaceChildren();
  $("cohorts").replaceChildren();
  $("status").textContent = "Checking the saved experiment and traces…";
  $("retry").hidden = true;
  try {
    retryStudy = load;
    const response = await fetch("manifest.json", { cache: "no-store" });
    if (!response.ok) throw Error("Manifest HTTP " + response.status);
    studyManifest = await response.json();
    data = await readStudyAsset(indexedStudy ? "catalog.json" : "study.json");
    if (data.analysis.cohorts.length !== 24 ||
        (indexedStudy ? data.sample_index.length : data.samples.length) !== 24)
      throw Error("Incomplete saved experiment");
    setupControls();
    aggregate();
    $("legend").replaceChildren();
    labels.forEach((name, i) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.style.borderColor = colors[i];
      b.setAttribute("aria-pressed", String(visible.has(i)));
      b.onclick = () => {
        stop();
        if (visible.has(i)) {
          if (visible.size === 1) {
            $("method-status").textContent =
              "Keep at least one method visible to inspect the trace.";
            return;
          }
          visible.delete(i);
        } else visible.add(i);
        $("method-status").textContent = "";
        b.setAttribute("aria-pressed", String(visible.has(i)));
        render();
      };
      $("legend").append(b);
    });
    $("sample").disabled = false;
    await choose();
    syncMotion();
  } catch (e) {
    $("workspace").hidden = true;
    $("finding").textContent =
      "The saved experiment could not be loaded. Use Retry in the desk below.";
    $("status").textContent = "Could not load checked evidence: " + e.message;
    $("retry").hidden = false;
  }
}
$("retry").onclick = async () => {
  await retryStudy();
  if (!$("workspace").hidden) $("sample").focus();
};
$("sample").onchange = () => {
  const n = Number($("sample").value);
  if (!Number.isInteger(n) || n < 1 || n > 16) {
    $("sample").value = String(sampleIndex);
    $("sample-status").textContent =
      "Choose a whole-number trace index from 1 to 16. The previous trace is unchanged.";
    return;
  }
  sampleIndex = n;
  choose();
};
$("time").oninput = () => {
  stop();
  at = Number($("time").value);
  render();
};
$("next").onclick = () => {
  stop();
  at = (at + 1) % current.trace.length;
  render();
};
$("complete").onclick = () => {
  stop();
  at = values.length;
  render();
};
$("play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  if (motion.matches) {
    $("custom-status").textContent =
      "Reduced motion: use the scrubber or Next draw.";
    return;
  }
  if (!traceIsVisible())
    $("chart").scrollIntoView({ block: "center", behavior: "auto" });
  at = 0;
  render();
  $("play").textContent = "Stop replay";
  timer = setInterval(() => {
    if (document.hidden || motion.matches || !traceIsVisible()) {
      stop();
      return;
    }
    at = Math.min(at + 8, values.length);
    render();
    if (at === values.length) stop();
  }, 120);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((e) => {
  if (!e[0].isIntersecting) stop();
}).observe($("chart"));
$("apply").onclick = () => {
  stop();
  try {
    const draws = parseDraws($("custom").value),
      next = replay(draws);
    stop();
    values = draws;
    current = next;
    custom = true;
    at = draws.length;
    $("time").max = at;
    $("note").value = readNote();
    $("note-label").textContent =
      "Your note for custom examples in this cohort";
    noteMessage();
    $("context").textContent =
      "User-supplied bounded example. Generating assumptions are not verified; no population conclusion or safety certificate.";
    $("custom-status").textContent =
      "Example accepted. Previous saved experiment is unchanged.";
    render();
  } catch (e) {
    $("custom-status").textContent =
      e.message + " Previous valid trace retained.";
  }
};
$("restore").onclick = choose;
motion.addEventListener("change", syncMotion);
$("note").addEventListener("focus", stop);
$("custom").addEventListener("focus", stop);
$("save").onclick = () => {
  stop();
  const durable = writeStore(noteKey(), $("note").value);
  drafts.set(noteKey(), $("note").value);
  $("note-status").textContent = durable
    ? "Note saved in this browser."
    : "Note kept in this tab until you reload or close it. Browser storage is unavailable; download a copy.";
};
$("cancel").onclick = () => {
  stop();
  $("note").value = readSaved();
  drafts.set(noteKey(), $("note").value);
  noteMessage();
};
$("export").onclick = () => {
  stop();
  const saved = readStore(noteKey());
  const payload = {
    application: "Capital Desk",
    source: data.source,
    source_pdf_sha256: data.source_pdf_sha256,
    protocol_commit: data.protocol_commit,
    correction_commit: data.correction_commit,
    context: custom ? "user_example" : cohort,
    preindexed_sample: custom ? null : sampleIndex,
    assumptions: {
      bounded_outcomes: [0, 1],
      point_null: [0.5, 0.5, 0.5, 0.5],
      c: 0.26,
      threshold: 20,
      stationary_conditional_means_required: true,
      assumptions_verified_for_user_input: false,
      production_or_clinical_validation: false,
    },
    viewed_draw: at,
    draws: values,
    trace: current.trace,
    first_crossings: current.tau,
    note: $("note").value,
    note_is_saved: saved !== null && saved === $("note").value,
    note_storage: storageKind(noteKey()),
    note_scope: custom
      ? "Custom examples in this cohort"
      : "Cohort and saved trace index",
    note_context: cohort,
    unsafe_comparator: "retrospective_max has no alpha-level guarantee",
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "sequential-capital-desk-trace.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("note-status").textContent =
    "Download requested. The JSON includes the full trace, current note, source and assumptions; user-input assumptions remain unverified.";
};
$("note").oninput = () => {
  stop();
  drafts.set(noteKey(), $("note").value);
  noteMessage();
};
addEventListener("resize", () => {
  if (current) render();
});
$("scale").onchange = () => {
  applyScale($("scale").value);
  writeStore(scaleKey, $("scale").value);
};
applyScale(readStore(scaleKey) || "1");
load();
