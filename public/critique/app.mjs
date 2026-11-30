// Critique recorder screen. Recordings are saved on this device (IndexedDB)
// every second while recording, so a crash, flat battery or closed tab loses
// almost nothing. The page itself is kept offline by sw.js.
import {
  backupFileName, buildZip, extensionFor, formatTime, levelFromBytes, pickMimeType, programFromCsv, recordingFileName, scoresCsv, uniqueNames,
} from "/critique/core.mjs";

const $ = (id) => document.getElementById(id);
const audio = $("audio");
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // the portal's limit per critique

// ---------- Saved data (IndexedDB) ----------
const DB_NAME = "inspire-critique";
let dbPromise;
function db() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("meta");
      req.result.createObjectStore("recordings", { keyPath: "id" });
      req.result.createObjectStore("chunks", { keyPath: ["recId", "seq"] });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}
async function tx(stores, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(stores, mode);
    const result = fn(t);
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error ?? new Error("Saving was cancelled."));
  });
}
const reqValue = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const putMeta = (key, value) => tx(["meta"], "readwrite", (t) => t.objectStore("meta").put(value, key));
const putRecording = (rec) => tx(["recordings"], "readwrite", (t) => t.objectStore("recordings").put(rec));

async function recordingChunks(recId) {
  const d = await db();
  const range = IDBKeyRange.bound([recId, 0], [recId, Infinity]);
  const rows = await reqValue(d.transaction("chunks").objectStore("chunks").getAll(range));
  return rows.sort((a, b) => a.seq - b.seq).map((r) => r.blob);
}
async function recordingBlob(rec) {
  return new Blob(await recordingChunks(rec.id), { type: rec.mime.split(";")[0] || "audio/webm" });
}
async function deleteRecording(recId) {
  await tx(["recordings", "chunks"], "readwrite", (t) => {
    t.objectStore("recordings").delete(recId);
    t.objectStore("chunks").delete(IDBKeyRange.bound([recId, 0], [recId, Infinity]));
  });
  recordings = recordings.filter((r) => r.id !== recId);
}

// ---------- State ----------
let competitors = []; // { key, pos, item, performer, studio, section, session, scratched, late, score }
let sessions = [];
let listName = "";
let recordings = []; // { id, kind: "critique" | "backup", key, mime, startedAt, durationMs, size, status, recovered }
let selected = null; // competitor key
let sessionFilter = "";
let search = "";
let confirmClear = false;
let confirmDelete = null; // competitor key waiting for a second tap
let confirmRerecord = false;

let stream = null;
let micLabel = "";
let audioCtx = null;
let analyser = null;
let meterFrame = 0;
let wakeLock = null;
let critique = null; // { rec, recorder, seq, started }
let backup = null; // same shape
let timerHandle = 0;
const mimeType = typeof MediaRecorder !== "undefined" ? pickMimeType((t) => MediaRecorder.isTypeSupported(t)) : "";

const latestFor = (key) => recordings
  .filter((r) => r.kind === "critique" && r.key === key && r.status === "saved")
  .sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
const byKey = (key) => competitors.find((c) => c.key === key) ?? null;
const describe = (c) => [c.item ? `Item ${c.item}` : "", c.performer].filter(Boolean).join(" – ");

function notice(text, kind = "") {
  const n = $("notice");
  n.textContent = text;
  n.className = `notice ${kind}`;
  n.hidden = !text;
}

async function saveProgram() {
  await putMeta("program", { listName, competitors, sessions });
}

// ---------- Microphone ----------
async function listMics() {
  if (!navigator.mediaDevices?.enumerateDevices) return;
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput");
  const sel = $("micSelect");
  const chosen = localStorage.getItem("critique-mic") ?? "";
  sel.innerHTML = "";
  sel.append(new Option("Default microphone", ""));
  devices.forEach((d, i) => {
    if (d.deviceId === "default" || !d.deviceId) return;
    sel.append(new Option(d.label || `Microphone ${i + 1}`, d.deviceId));
  });
  sel.value = [...sel.options].some((o) => o.value === chosen) ? chosen : "";
}

async function startMic() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    notice("This browser can't record. Use Chrome or Edge on Windows, or Safari on an iPad.", "error");
    return false;
  }
  const deviceId = $("micSelect").value;
  try {
    const next = await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { deviceId: { exact: deviceId } } : true,
    });
    stopMic();
    stream = next;
    const track = stream.getAudioTracks()[0];
    micLabel = track?.label || "Microphone";
    track?.addEventListener("ended", () => {
      notice("The microphone was disconnected. What was recorded so far is saved. Plug it back in and tap Start microphone.", "error");
      if (critique) critique.problem = "The microphone was disconnected part-way through.";
      if (backup) backupFailed("The microphone was disconnected, so the backup recording stopped.");
      stopRecorders();
      stopMic();
      render();
    });
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") await audioCtx.resume();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    drawMeter();
    await listMics(); // names appear once permission is given
    if (deviceId) $("micSelect").value = deviceId;
    notice("");
    return true;
  } catch (e) {
    const denied = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
    notice(denied
      ? "Microphone access was blocked. Allow the microphone for this site (the icon in the address bar, or iPad Settings › Safari › Microphone), then try again."
      : "Couldn't start that microphone. Check it's plugged in, or choose another.", "error");
    return false;
  } finally {
    render();
  }
}

function stopMic() {
  cancelAnimationFrame(meterFrame);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  analyser = null;
  $("meterBar").style.width = "0";
}

function drawMeter() {
  if (!analyser) return;
  const bytes = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(bytes);
  const level = levelFromBytes(bytes);
  for (const st of [critique, backup]) if (st && level > st.peak) st.peak = level;
  const bar = $("meterBar");
  bar.style.width = `${Math.round(level * 100)}%`;
  bar.className = level > 0.92 ? "loud" : level > 0.08 ? "good" : "";
  meterFrame = requestAnimationFrame(drawMeter);
}

// ---------- Recording ----------
function newRecorder(kind, key) {
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 });
  const rec = {
    id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    key,
    mime: recorder.mimeType || mimeType || "audio/webm",
    startedAt: Date.now(),
    durationMs: 0,
    size: 0,
    status: "recording",
    mic: micLabel,
  };
  const state = { rec, recorder, seq: 0, started: performance.now(), lastData: performance.now(), peak: 0, problem: "", stopping: false, saving: Promise.resolve() };
  const flag = (message) => {
    if (!state.problem) state.problem = message;
    if (kind === "backup") backupFailed(message);
    else render();
  };
  state.flag = flag;
  recorder.ondataavailable = (ev) => {
    if (!ev.data || ev.data.size === 0) return;
    state.lastData = performance.now();
    const seq = state.seq++;
    rec.size += ev.data.size;
    rec.durationMs = Math.round(performance.now() - state.started);
    // Each second is saved straight away, in order.
    state.saving = state.saving.then(() => tx(["chunks", "recordings"], "readwrite", (t) => {
      t.objectStore("chunks").put({ recId: rec.id, seq, blob: ev.data });
      t.objectStore("recordings").put({ ...rec });
    })).catch(() => {
      flag("This device ran out of space, so part of the recording couldn't be saved. Export and clear old recordings.");
    });
  };
  state.finished = new Promise((resolve) => {
    recorder.onstop = () => {
      if (!state.stopping) flag(kind === "backup" ? "The backup recording stopped by itself." : "The recording stopped by itself.");
      resolve();
    };
  });
  recorder.onerror = () => flag("The recorder hit a problem with the microphone. What was recorded so far is saved.");
  return state;
}

async function finish(state) {
  if (!state) return;
  state.stopping = true;
  if (state.recorder.state !== "inactive") state.recorder.stop();
  await state.finished;
  await state.saving;
  state.rec.status = "saved";
  state.rec.durationMs = Math.round(performance.now() - state.started);
  await putRecording({ ...state.rec });
  const i = recordings.findIndex((r) => r.id === state.rec.id);
  if (i === -1) recordings.push(state.rec); else recordings[i] = state.rec;
}

async function startCritique() {
  const c = byKey(selected);
  if (!c || critique) return;
  if (latestFor(c.key) && !confirmRerecord) {
    confirmRerecord = true;
    render();
    return;
  }
  confirmRerecord = false;
  if (!stream && !(await startMic())) return;
  if (lastFailed?.key === c.key) lastFailed = null;
  try {
    critique = newRecorder("critique", c.key);
  } catch {
    notice("Couldn't start recording on this device.", "error");
    return;
  }
  critique.recorder.start(1000);
  recordings.push(critique.rec);
  await putRecording({ ...critique.rec });
  keepAwake(true);
  if (!timerHandle) timerHandle = setInterval(tick, 250);
  notice("");
  render();
}

async function stopCritique() {
  if (!critique) return;
  const state = critique;
  critique = null;
  await finish(state);
  if (!backup) keepAwake(false);
  if (state.rec.size > 0) {
    // Keep only the newest recording for each competitor.
    for (const r of recordings.filter((x) => x.kind === "critique" && x.key === state.rec.key && x.id !== state.rec.id)) {
      await deleteRecording(r.id);
    }
  }
  if (state.rec.size === 0) {
    await deleteRecording(state.rec.id);
    lastFailed = { key: state.rec.key, message: state.problem || "Nothing was recorded. Check the microphone level bar moves, then record again." };
    notice("");
    render();
    return;
  }
  lastFailed = null;
  checking = state.rec.id;
  notice("");
  render();
  state.rec.check = await checkRecording(state);
  checking = null;
  await putRecording({ ...state.rec });
  await autoSaveCritique(state.rec);
  render();
  $("scoreInput").focus({ preventScroll: true });
}

async function toggleBackup() {
  if (backup) {
    const state = backup;
    backup = null;
    await finish(state);
    if (!critique) keepAwake(false);
    if (state.rec.size === 0) {
      await deleteRecording(state.rec.id);
      backupFailed("The backup recording didn't save anything. Check the microphone, then tap Start backup.");
    } else if (!state.problem) {
      notice(`Backup saved (${formatTime(state.rec.durationMs / 1000)}).`, "ok");
      await autoSaveBackup(state.rec);
    }
    render();
    return;
  }
  backupAlert = "";
  if (!stream && !(await startMic())) return;
  try {
    backup = newRecorder("backup", null);
  } catch {
    notice("Couldn't start the backup recording on this device.", "error");
    return;
  }
  backup.recorder.start(5000);
  backupPart = 1;
  backupNote = "";
  recordings.push(backup.rec);
  await putRecording({ ...backup.rec });
  keepAwake(true);
  if (!timerHandle) timerHandle = setInterval(tick, 250);
  render();
}

function stopRecorders() {
  if (critique) stopCritique();
  if (backup) toggleBackup();
}

async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) wakeLock = await navigator.wakeLock.request("screen");
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* not supported or not allowed: fine */ }
}

// ---------- Checks ----------
let lastFailed = null; // { key, message } when a recording saved nothing at all
let checking = null; // id of the recording being checked
let backupAlert = ""; // why the backup stopped (shown until the backup is restarted or dismissed)

/** Big red warning that the backup recording has stopped. Recording what's left is still saved. */
function backupFailed(message) {
  backupAlert = message;
  const state = backup;
  if (state) {
    if (!state.problem) state.problem = message;
    backup = null;
    finish(state).catch(() => {}).then(() => render());
  }
  render();
  try { navigator.vibrate?.([300, 150, 300]); } catch { /* fine */ }
}

/**
 * Check a finished critique: it opens and plays, it's about as long as it should be,
 * and the microphone actually heard something. Returns { ok, message }.
 */
async function checkRecording(state) {
  const rec = state.rec;
  const seconds = rec.durationMs / 1000;
  const problems = [];
  if (state.problem) problems.push(state.problem);
  if (state.peak < QUIET_LEVEL) problems.push("Hardly any sound was heard. Check the microphone is switched on and the level bar moves when you talk.");
  if (seconds < 1) problems.push("The recording is less than a second long.");
  try {
    const blob = await recordingBlob(rec);
    if (!blob.size) throw new Error("empty");
    const played = await playableSeconds(blob, seconds);
    if (played != null && played < seconds * 0.8 - 2) {
      problems.push(`Part of the recording is missing (it plays for ${formatTime(played)} of ${formatTime(seconds)}).`);
    }
  } catch {
    problems.push("The recording was saved but won't play back.");
  }
  if (rec.size > MAX_UPLOAD_BYTES) problems.push("It's over 20 MB, which is too big to upload to the portal. Keep critiques under about 40 minutes.");
  return problems.length ? { ok: false, message: problems.join(" ") } : { ok: true, message: "" };
}

/** How long the recording plays for, by decoding it (null when too long to decode safely on an iPad). */
async function playableSeconds(blob, expected) {
  if (expected > 600) {
    // Very long: just make sure it opens.
    await new Promise((resolve, reject) => {
      const a = new Audio();
      const url = URL.createObjectURL(blob);
      a.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(); };
      a.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unplayable")); };
      a.preload = "metadata";
      a.src = url;
    });
    return null;
  }
  audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
  const buffer = await audioCtx.decodeAudioData(await blob.arrayBuffer());
  return buffer.duration;
}

const QUIET_LEVEL = 0.15; // meter level; normal talking reaches 0.3 or more

const BACKUP_PART_MS = 4 * 60 * 60 * 1000; // a new backup file every 4 hours
let backupPart = 0; // which backup file of this run is recording (1, 2, 3…)
let backupNote = ""; // "New backup file started…" shown in the backup box
let rolling = false;

const clockTime = (d = new Date()) => {
  const h = d.getHours();
  return `${h % 12 || 12}.${String(d.getMinutes()).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
};

/** Start the next backup file first (so nothing is missed), then close and save the previous one. */
async function rolloverBackup() {
  if (!backup || rolling) return;
  rolling = true;
  const old = backup;
  try {
    const next = newRecorder("backup", null);
    next.recorder.start(5000);
    backup = next;
    backupPart += 1;
    recordings.push(next.rec);
    await putRecording({ ...next.rec });
  } catch {
    rolling = false;
    backupFailed("Couldn't start the next 4-hour backup file. Tap Restart backup.");
    return;
  }
  await finish(old);
  const saved = await autoSaveBackup(old.rec, true);
  backupNote = `New backup file ${backupPart} started at ${clockTime()}. The previous 4-hour file is saved on this device${saved ? ` and in "${storageFolder.name}"` : ""}.`;
  rolling = false;
  render();
}

function tick() {
  const now = performance.now();
  // Long sessions: the backup starts a fresh file every 4 hours, so no single file gets too big.
  if (backup && !rolling && now - backup.started >= BACKUP_PART_MS) rolloverBackup();
  // Watch for recordings that have quietly stopped saving.
  if (critique && !critique.problem && (critique.recorder.state !== "recording" || now - critique.lastData > 6000)) {
    critique.flag("The recording stopped saving part-way through.");
  }
  if (backup && !rolling && (backup.recorder.state !== "recording" || now - backup.lastData > 15000)) {
    backupFailed(backup.recorder.state !== "recording" ? "The backup recording stopped by itself." : "The backup recording stopped saving.");
  }
  if (critique) $("timer").textContent = formatTime((performance.now() - critique.started) / 1000);
  if (backup) {
    $("backupStatus").textContent = `Recording backup${backupPart > 1 ? ` (file ${backupPart})` : ""}: ${formatTime((performance.now() - backup.started) / 1000)}. A new file starts every 4 hours.`;
  }
  if (!critique && !backup) { clearInterval(timerHandle); timerHandle = 0; }
}

// ---------- Playback ----------
let playingKey = null;
async function playBack(key) {
  if (playingKey === key) {
    audio.pause();
    playingKey = null;
    render();
    return;
  }
  const rec = latestFor(key);
  if (!rec) return;
  if (audio.src) URL.revokeObjectURL(audio.src);
  audio.src = URL.createObjectURL(await recordingBlob(rec));
  playingKey = key;
  audio.play().catch(() => { playingKey = null; render(); });
  render();
}
audio.addEventListener("ended", () => { playingKey = null; render(); });

// ---------- Loading, adding, exporting ----------
async function loadProgram(file) {
  try {
    const parsed = programFromCsv(await file.text());
    // Keep recordings and scores for competitors already here (matched by item number and name).
    const old = new Map(competitors.map((c) => [`${c.item}|${c.performer}`.toLowerCase(), c]));
    const late = competitors.filter((c) => c.late);
    const keepKeys = new Map();
    for (const c of parsed.competitors) {
      const was = old.get(`${c.item}|${c.performer}`.toLowerCase());
      if (was) { keepKeys.set(was.key, c.key); c.score = was.score ?? ""; }
    }
    for (const r of recordings) {
      if (r.kind === "critique" && keepKeys.has(r.key)) {
        r.key = keepKeys.get(r.key);
        await putRecording(r);
      }
    }
    competitors = [...parsed.competitors, ...late.filter((c) => !parsed.competitors.some((p) => p.item && p.item === c.item))];
    sessions = parsed.sessions;
    listName = file.name.replace(/\.csv$/i, "").replace(/-program$/i, "").replace(/-/g, " ");
    selected = competitors.find((c) => !c.scratched)?.key ?? null;
    sessionFilter = "";
    await saveProgram();
    notice(`Loaded ${parsed.competitors.length} competitors. They're saved on this device.`, "ok");
    navigator.storage?.persist?.().catch(() => {});
  } catch (e) {
    notice(e instanceof Error ? e.message : "Couldn't read that file.", "error");
  }
  render();
}

async function addCompetitor(ev) {
  ev.preventDefault();
  const performer = $("addName").value.trim();
  if (!performer) return;
  const c = {
    key: `late-${Date.now()}`,
    pos: competitors.length,
    item: $("addItem").value.trim().toUpperCase(),
    performer,
    studio: "",
    section: $("addSection").value.trim(),
    session: sessionFilter,
    scratched: false,
    late: true,
    score: "",
  };
  // Put a numbered late entry after the last competitor with an earlier item number.
  const num = (s) => { const m = /^(\d+)([A-Z]*)$/.exec(s ?? ""); return m ? Number(m[1]) * 100 + (m[2] ? m[2].charCodeAt(0) - 64 : 0) : null; };
  let at = competitors.length;
  if (num(c.item) != null) {
    const before = competitors.map((x, i) => [num(x.item), i]).filter(([n]) => n != null && n <= num(c.item));
    if (before.length) at = before[before.length - 1][1] + 1;
  }
  competitors.splice(at, 0, c);
  competitors.forEach((x, i) => { x.pos = i; });
  selected = c.key;
  $("addForm").reset();
  $("addForm").hidden = true;
  await saveProgram();
  notice(`Added ${describe(c)}.`, "ok");
  render();
}

function download(chunks, name) {
  const url = URL.createObjectURL(new Blob(chunks, { type: "application/zip" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const safe = (s) => s.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
const stamp = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Every critique (newest take per competitor) as [{ name, blob }], plus Scores.csv if any scores.
async function critiqueFiles() {
  const list = competitors.filter((c) => latestFor(c.key));
  const files = [];
  for (const c of list) {
    const rec = latestFor(c.key);
    files.push({ name: recordingFileName(c, extensionFor(rec.mime)), blob: await recordingBlob(rec) });
  }
  const names = uniqueNames(files.map((f) => f.name));
  files.forEach((f, i) => { f.name = names[i]; });
  const scored = competitors.map((c) => ({ ...c, recorded: !!latestFor(c.key) }));
  if (scored.some((c) => c.score)) {
    files.push({ name: "Scores.csv", blob: new Blob([scoresCsv(scored, $("adjInput").value.trim())], { type: "text/csv" }) });
  }
  return { files, recorded: list.length, unnumbered: list.filter((c) => !c.item).length };
}

async function backupFiles() {
  const list = recordings.filter((r) => r.kind === "backup" && r.status === "saved").sort((a, b) => a.startedAt - b.startedAt);
  const files = [];
  for (const r of list) {
    files.push({ name: backupFileName(new Date(r.startedAt), extensionFor(r.mime)), blob: await recordingBlob(r) });
  }
  const names = uniqueNames(files.map((f) => f.name));
  files.forEach((f, i) => { f.name = names[i]; });
  return files;
}

async function zipOf(files) {
  const parts = [];
  for (const f of files) parts.push({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) });
  return buildZip(parts);
}

// Windows (Chrome/Edge) can save straight into a folder the adjudicator chooses.
// iPads can't, so those fall back to a zip download.
const canPickFolder = typeof window.showDirectoryPicker === "function";

/** Ask for a folder. Must be called straight from the button tap. Returns null if cancelled. */
async function pickFolder(id) {
  try {
    return await window.showDirectoryPicker({ id, mode: "readwrite", startIn: "documents" });
  } catch (e) {
    if (e && e.name === "AbortError") return null;
    throw e;
  }
}

// ---------- Storage folder (chosen once, confirmed each time the recorder opens) ----------
let storageFolder = null; // the chosen folder (remembered on this device)
let folderReady = false; // permission to write into it has been given this session
let folderPrompt = false; // show the "confirm storage folder" box

async function folderAllowed(ask) {
  if (!storageFolder) return false;
  try {
    let p = await storageFolder.queryPermission({ mode: "readwrite" });
    if (p !== "granted" && ask) p = await storageFolder.requestPermission({ mode: "readwrite" });
    folderReady = p === "granted";
  } catch {
    folderReady = false;
  }
  return folderReady;
}

/** "Use this folder": the browser may ask once to allow saving into it. */
async function confirmFolder() {
  if (!(await folderAllowed(true))) {
    notice(`Saving into "${storageFolder?.name}" wasn't allowed. Tap Use this folder again and choose Allow, or choose a different folder.`, "error");
    render();
    return;
  }
  folderPrompt = false;
  notice(`Voice critiques will be saved into "${storageFolder.name}" as you record.`, "ok");
  render();
  await saveExistingToFolder();
}

async function chooseStorageFolder() {
  try {
    const dir = await pickFolder("critiques");
    if (!dir) return;
    storageFolder = dir;
    folderReady = true;
    folderPrompt = false;
    try { await putMeta("folder", dir); } catch { /* remembered for this session only */ }
    notice(`Voice critiques will be saved into "${dir.name}" as you record.`, "ok");
    render();
    await saveExistingToFolder();
  } catch {
    notice("Couldn't use that folder. Try another one.", "error");
  }
}

/** Recordings already on the device go into the folder too, so it holds the full set. */
async function saveExistingToFolder() {
  if (!folderReady || !competitors.some((c) => latestFor(c.key))) return;
  try {
    const { files, recorded } = await critiqueFiles();
    await writeToFolder(storageFolder, files);
    for (const r of recordings) if (r.kind === "critique" && r.status === "saved") r.inFolder = storageFolder.name;
    notice(`Voice critiques will be saved into "${storageFolder.name}" as you record. The ${recorded} already recorded ${recorded === 1 ? "has" : "have"} been saved there too.`, "ok");
  } catch {
    notice(`Couldn't save the earlier recordings into "${storageFolder.name}". They're still on this device.`, "error");
  }
  render();
}

/** After each critique: save it into the storage folder (and refresh Scores.csv). */
async function autoSaveCritique(rec) {
  if (!storageFolder) return;
  const c = byKey(rec.key);
  if (!c) return;
  if (!folderReady) {
    rec.folderProblem = `Not saved into "${storageFolder.name}" yet: tap Use this folder at the top. It's safe on this device.`;
    return;
  }
  try {
    await writeToFolder(storageFolder, [{ name: recordingFileName(c, extensionFor(rec.mime)), blob: await recordingBlob(rec) }]);
    rec.inFolder = storageFolder.name;
    rec.folderProblem = "";
    await autoSaveScores();
  } catch {
    rec.inFolder = "";
    rec.folderProblem = `Couldn't save into the folder "${storageFolder.name}" (unplugged drive or no space?). It's still safe on this device.`;
  }
  await putRecording({ ...rec });
}

async function autoSaveBackup(rec, quiet = false) {
  if (!storageFolder || !folderReady) return false;
  try {
    await writeToFolder(storageFolder, [{ name: backupFileName(new Date(rec.startedAt), extensionFor(rec.mime)), blob: await recordingBlob(rec) }]);
    if (!quiet) notice(`Backup saved (${formatTime(rec.durationMs / 1000)}), also in "${storageFolder.name}".`, "ok");
    return true;
  } catch {
    backupAlert = `The backup is saved on this device, but couldn't be saved into the folder "${storageFolder.name}".`;
    render();
    return false;
  }
}

async function autoSaveScores() {
  if (!storageFolder || !folderReady || !competitors.some((c) => c.score)) return;
  try {
    const scored = competitors.map((c) => ({ ...c, recorded: !!latestFor(c.key) }));
    await writeToFolder(storageFolder, [{ name: "Scores.csv", blob: new Blob([scoresCsv(scored, $("adjInput").value.trim())], { type: "text/csv" }) }]);
  } catch { /* scores are still on the device and in every export */ }
}

/** Write files straight into the folder (no sub-folders). Same name = replaced with the newest. */
async function writeToFolder(dir, files) {
  for (const f of files) {
    const handle = await dir.getFileHandle(f.name, { create: true });
    const out = await handle.createWritable();
    await out.write(f.blob);
    await out.close();
  }
}

function exportedMessage(count, unnumbered, folder) {
  const n = `${count} recording${count === 1 ? "" : "s"}`;
  return (folder ? `Saved ${n} into "${folder}".` : `Exported ${n}.`) +
    ` On the portal, open the competition's Critiques tab and choose ${folder ? "these files" : "this zip"} under Upload Recordings.` +
    (unnumbered ? ` ${unnumbered} ha${unnumbered === 1 ? "s" : "ve"} no item number, so add ${unnumbered === 1 ? "it" : "them"} with "Add critique" on the right entry.` : "");
}

async function exportRecordings() {
  if (!competitors.some((c) => latestFor(c.key) || c.score)) {
    notice("There are no recordings to export yet.", "error");
    return;
  }
  notice("Making the zip…");
  try {
    const { files, recorded, unnumbered } = await critiqueFiles();
    const name = safe(["Critiques", listName, $("adjInput").value.trim(), stamp()].filter(Boolean).join(" - ")) + ".zip";
    download(await zipOf(files), name);
    notice(exportedMessage(recorded, unnumbered, null), "ok");
  } catch {
    notice("Couldn't make the zip. This device may be low on memory or space.", "error");
  }
}

async function saveCritiquesToFolder() {
  if (!competitors.some((c) => latestFor(c.key) || c.score)) {
    notice("There are no recordings to save yet.", "error");
    return;
  }
  if (!canPickFolder) {
    notice("This device can't save into a folder (iPads can't), so here's a zip instead.");
    return exportRecordings();
  }
  try {
    const dir = await pickFolder("critiques");
    if (!dir) return;
    notice("Saving into the folder…");
    const { files, recorded, unnumbered } = await critiqueFiles();
    await writeToFolder(dir, files);
    notice(exportedMessage(recorded, unnumbered, dir.name), "ok");
  } catch {
    notice("Couldn't save into that folder. Check it isn't read-only and the drive has space, or use Export recordings (zip).", "error");
  }
}

async function exportBackups() {
  if (!recordings.some((r) => r.kind === "backup" && r.status === "saved")) return;
  notice("Making the backup zip…");
  try {
    const files = await backupFiles();
    download(await zipOf(files), safe(["Critique backups", listName, stamp()].filter(Boolean).join(" - ")) + ".zip");
    notice(`Saved ${files.length} backup recording${files.length === 1 ? "" : "s"} as a zip. Keep it until all critiques are on the portal.`, "ok");
  } catch {
    notice("Couldn't make the backup zip. This device may be low on memory or space.", "error");
  }
}

async function saveBackupsToFolder() {
  if (!recordings.some((r) => r.kind === "backup" && r.status === "saved")) return;
  if (!canPickFolder) {
    notice("This device can't save into a folder (iPads can't), so here's a zip instead.");
    return exportBackups();
  }
  try {
    const dir = await pickFolder("critique-backups");
    if (!dir) return;
    notice("Saving the backups into the folder…");
    const files = await backupFiles();
    await writeToFolder(dir, files);
    notice(`Saved ${files.length} backup recording${files.length === 1 ? "" : "s"} into "${dir.name}". Keep ${files.length === 1 ? "it" : "them"} until all critiques are on the portal.`, "ok");
  } catch {
    notice("Couldn't save into that folder. Check it isn't read-only and the drive has space, or use Save as zip.", "error");
  }
}

async function clearAll() {
  if (!confirmClear) { confirmClear = true; render(); setTimeout(() => { confirmClear = false; render(); }, 4000); return; }
  confirmClear = false;
  await tx(["meta", "recordings", "chunks"], "readwrite", (t) => {
    t.objectStore("recordings").clear();
    t.objectStore("chunks").clear();
    t.objectStore("meta").delete("program");
  });
  competitors = []; sessions = []; recordings = []; listName = ""; selected = null;
  notice("Cleared. All competitors and recordings were removed from this device.", "ok");
  render();
}

async function removeRecording(key) {
  if (confirmDelete !== key) { confirmDelete = key; render(); setTimeout(() => { if (confirmDelete === key) { confirmDelete = null; render(); } }, 4000); return; }
  confirmDelete = null;
  const rec = latestFor(key);
  if (rec) await deleteRecording(rec.id);
  if (playingKey === key) { audio.pause(); playingKey = null; }
  render();
}

// ---------- Screen ----------
function visible() {
  const q = search.trim().toLowerCase();
  return competitors.filter((c) =>
    (!sessionFilter || c.session === sessionFilter || c.late && !c.session) &&
    (!q || `${c.item} ${c.performer} ${c.section} ${c.studio}`.toLowerCase().includes(q)));
}

function selectNext() {
  const list = visible();
  const from = list.findIndex((c) => c.key === selected);
  const next = list.slice(from + 1).find((c) => !c.scratched && !latestFor(c.key)) ?? list.slice(from + 1).find((c) => !c.scratched);
  if (next) select(next.key);
}

function select(key) {
  if (critique) return;
  selected = key;
  confirmRerecord = false;
  render();
  document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.scrollIntoView({ block: "nearest" });
}

function render() {
  const has = competitors.length > 0;
  const c = byKey(selected);
  const rec = c ? latestFor(c.key) : null;

  $("listName").textContent = has ? `${listName || "Program"} · ${competitors.length} competitors` : "No competitors loaded";
  $("empty").hidden = has;
  $("filters").hidden = !has;
  $("folderBtn").disabled = $("exportBtn").disabled = !recordings.some((r) => r.kind === "critique" && r.status === "saved") && !competitors.some((x) => x.score);
  $("clearBtn").disabled = (!has && !recordings.length) || !!critique || !!backup;
  $("clearBtn").textContent = confirmClear ? "Tap again to clear all" : "Clear all";
  $("clearBtn").classList.toggle("btn-danger", confirmClear);
  $("loadBtn").disabled = !!critique;

  // Recorder panel
  const now = $("now");
  now.className = `now${critique ? " recording" : rec ? " done" : ""}`;
  $("nowLabel").textContent = critique ? "● Recording" : !c ? "Ready" : rec ? `Recorded ${formatTime(rec.durationMs / 1000)}${rec.recovered ? " (recovered)" : ""}` : c.scratched ? "Scratched" : "Up now";
  $("nowTitle").textContent = c ? describe(c) : has ? "Choose a competitor below" : "Load the program to start";
  $("nowDetail").textContent = c ? [c.section, c.studio && c.studio !== c.performer ? c.studio : ""].filter(Boolean).join(" · ") : "";
  if (!critique) $("timer").textContent = rec ? formatTime(rec.durationMs / 1000) : "0:00";
  const result = $("result");
  const failedHere = lastFailed && c && lastFailed.key === c.key;
  if (critique && critique.problem) {
    result.className = "result bad";
    result.textContent = `✗ Problem: ${critique.problem}`;
  } else if (critique) {
    result.className = "result";
    result.textContent = "";
  } else if (failedHere) {
    result.className = "result bad";
    result.textContent = `✗ Recording failed. ${lastFailed.message}`;
  } else if (rec && checking === rec.id) {
    result.className = "result busy";
    result.textContent = "Checking the recording…";
  } else if (rec?.check?.ok) {
    result.className = "result good";
    result.textContent = `✓ Recording successful: ${formatTime(rec.durationMs / 1000)}, sound OK, saved on this device${rec.inFolder ? ` and in "${rec.inFolder}"` : ""}.`;
    if (rec.folderProblem) {
      result.className = "result warn";
      result.textContent += ` ⚠ ${rec.folderProblem}`;
    }
  } else if (rec?.check) {
    result.className = "result bad";
    result.textContent = `✗ Recording problem. ${rec.check.message} Listen to it, and tap Record again if needed.`;
  } else if (rec?.recovered) {
    result.className = "result warn";
    result.textContent = "This recording was cut off when the recorder closed and has been recovered. Listen to check it.";
  } else {
    result.className = "result";
    result.textContent = "";
  }
  result.hidden = !result.textContent;
  const alertBox = $("backupAlert");
  alertBox.hidden = !backupAlert;
  $("backupAlertText").textContent = backupAlert;
  $("recBtn").disabled = !c || !!critique;
  $("recBtn").textContent = confirmRerecord ? "Tap again to record over it" : rec ? "● Record again" : "● Record";
  $("recBtn").classList.toggle("confirm", confirmRerecord);
  $("stopBtn").disabled = !critique;
  $("nextBtn").disabled = !has || !!critique;
  const score = $("scoreInput");
  score.disabled = !c;
  if (document.activeElement !== score) score.value = c?.score ?? "";

  // Storage folder
  const fp = $("folderPrompt");
  fp.hidden = !folderPrompt;
  if (folderPrompt) {
    $("fpText").textContent = !canPickFolder
      ? "This device can't save straight into a folder (iPads can't). Recordings are kept safely on this device. At the end of the session, tap Export recordings (zip)."
      : storageFolder
        ? `Voice critiques will be saved into the folder "${storageFolder.name}". Is that right for this session?`
        : "Where should the voice critiques be saved? Choose a folder (for example a USB stick or a folder in Documents). Every critique is saved into it as soon as you press Stop.";
    $("fpUse").hidden = !canPickFolder || !storageFolder;
    $("fpUse").textContent = storageFolder ? `Use "${storageFolder.name}"` : "";
    $("fpChoose").hidden = !canPickFolder;
    $("fpChoose").textContent = storageFolder ? "Choose a different folder" : "Choose folder";
    $("fpChoose").className = storageFolder ? "btn btn-quiet" : "btn";
    $("fpLater").textContent = canPickFolder ? "Not now" : "OK";
  }
  const fs = $("folderStatus");
  fs.className = `folder-status${storageFolder && folderReady ? " ok" : storageFolder ? " warn" : ""}`;
  fs.textContent = !canPickFolder
    ? "Saved on this device. Use Export recordings (zip) at the end."
    : storageFolder && folderReady
      ? `Saving critiques into: ${storageFolder.name}`
      : storageFolder
        ? `Not saving into "${storageFolder.name}" yet`
        : "No storage folder chosen";
  $("folderChange").hidden = !canPickFolder;
  $("folderChange").textContent = storageFolder && !folderReady ? "Use this folder" : storageFolder ? "Change" : "Choose folder";

  // Microphone and backup
  $("micStatus").textContent = stream ? `Listening: ${micLabel}` : "Microphone not started yet.";
  $("micBtn").textContent = stream ? "Restart microphone" : "Start microphone";
  $("micBtn").disabled = !!critique || !!backup;
  $("micSelect").disabled = !!critique || !!backup;
  const backups = recordings.filter((r) => r.kind === "backup" && r.status === "saved");
  $("backupBtn").textContent = backup ? "Stop backup" : "Start backup";
  $("backupBtn").classList.toggle("btn-danger", !!backup);
  $("backupBox").classList.toggle("on", !!backup);
  $("backupNote").textContent = backup ? backupNote : "";
  $("backupNote").hidden = !backup || !backupNote;
  $("backupBox").classList.toggle("failed", !backup && !!backupAlert);
  $("backupExportBtn").disabled = !backups.length;
  $("backupFolderBtn").disabled = !backups.length;
  if (!backup) {
    $("backupStatus").textContent = backups.length
      ? `${backups.length} backup${backups.length === 1 ? "" : "s"} saved on this device (${formatTime(backups.reduce((n, r) => n + r.durationMs, 0) / 1000)} in total).`
      : "Records everything, start to finish, in case a critique goes wrong.";
  }

  // Sessions and search
  const sel = $("sessionSelect");
  const want = ["", ...sessions].join("|");
  if (sel.dataset.list !== want) {
    sel.innerHTML = "";
    sel.append(new Option("All sessions", ""));
    sessions.forEach((s) => sel.append(new Option(s, s)));
    sel.dataset.list = want;
  }
  sel.value = sessionFilter;
  sel.hidden = sessions.length === 0;
  const list = visible();
  const done = list.filter((x) => latestFor(x.key)).length;
  $("progressText").textContent = `${done} of ${list.filter((x) => !x.scratched).length} recorded`;

  // List
  const ul = $("list");
  ul.innerHTML = "";
  for (const x of list) {
    const r = latestFor(x.key);
    const li = document.createElement("li");
    const bad = (r?.check && !r.check.ok) || (lastFailed && lastFailed.key === x.key);
    li.className = `row${x.key === selected ? " selected" : ""}${r ? " recorded" : ""}${bad ? " problem" : ""}${x.scratched ? " scratched" : ""}${critique?.rec.key === x.key ? " recording" : ""}`;
    li.dataset.key = x.key;

    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "pick";
    pick.disabled = !!critique;
    pick.innerHTML = `<span class="item"></span><span class="who"><strong></strong><small></small></span>`;
    pick.querySelector(".item").textContent = x.item || "–";
    pick.querySelector("strong").textContent = x.performer;
    pick.querySelector("small").textContent = [x.section, x.studio && x.studio !== x.performer ? x.studio : ""].filter(Boolean).join(" · ");
    const tags = [];
    if (x.late) tags.push(["Late", "tag-late"]);
    if (x.scratched) tags.push(["Scratched", "tag-scratched"]);
    for (const [label, cls] of tags) {
      const t = document.createElement("span");
      t.className = `tag ${cls}`;
      t.textContent = label;
      pick.querySelector("strong").append(t);
    }
    pick.onclick = () => select(x.key);
    li.append(pick);

    const status = document.createElement("span");
    status.className = "status";
    status.textContent = critique?.rec.key === x.key ? "● Recording" : bad ? "✗ Problem" : r ? `✓ ${formatTime(r.durationMs / 1000)}` : "";
    if (x.score) {
      const s = document.createElement("span");
      s.className = "score";
      s.textContent = `Score ${x.score}`;
      status.append(s);
    }
    li.append(status);

    const tools = document.createElement("span");
    tools.className = "tools";
    if (r) {
      const play = document.createElement("button");
      play.type = "button";
      play.className = "tool";
      play.textContent = playingKey === x.key ? "Pause" : "▶ Listen";
      play.disabled = !!critique;
      play.onclick = () => playBack(x.key);
      const del = document.createElement("button");
      del.type = "button";
      del.className = `tool${confirmDelete === x.key ? " confirm" : ""}`;
      del.textContent = confirmDelete === x.key ? "Tap to delete" : "Delete";
      del.disabled = !!critique;
      del.onclick = () => removeRecording(x.key);
      tools.append(play, del);
    }
    li.append(tools);
    ul.append(li);
  }
}

async function showStorage() {
  try {
    const est = await navigator.storage?.estimate?.();
    const persisted = await navigator.storage?.persisted?.();
    const used = est?.usage ? ` (${(est.usage / 1024 / 1024).toFixed(0)} MB used)` : "";
    $("storage").textContent = `Recordings are saved on this device as you go${used}${persisted ? ", protected from automatic clean-up" : ""}.`;
  } catch { /* fine */ }
}

// ---------- Wiring ----------
$("loadBtn").onclick = () => $("loadInput").click();
$("loadInput").onchange = (e) => { const f = e.target.files?.[0]; if (f) loadProgram(f); e.target.value = ""; };
$("addBtn").onclick = () => { $("addForm").hidden = !$("addForm").hidden; if (!$("addForm").hidden) $("addName").focus(); };
$("addCancel").onclick = () => { $("addForm").reset(); $("addForm").hidden = true; };
$("addForm").onsubmit = addCompetitor;
$("exportBtn").onclick = exportRecordings;
$("clearBtn").onclick = clearAll;
$("recBtn").onclick = startCritique;
$("stopBtn").onclick = stopCritique;
$("nextBtn").onclick = selectNext;
$("micBtn").onclick = startMic;
$("micSelect").onchange = () => { localStorage.setItem("critique-mic", $("micSelect").value); if (stream) startMic(); };
$("backupBtn").onclick = toggleBackup;
$("fpUse").onclick = confirmFolder;
$("fpChoose").onclick = chooseStorageFolder;
$("fpLater").onclick = () => { folderPrompt = false; render(); };
$("folderChange").onclick = () => (storageFolder && !folderReady ? confirmFolder() : chooseStorageFolder());
$("backupAlertRestart").onclick = () => { if (!backup) toggleBackup(); };
$("backupAlertDismiss").onclick = () => { backupAlert = ""; render(); };
$("backupExportBtn").onclick = exportBackups;
$("backupFolderBtn").onclick = saveBackupsToFolder;
$("folderBtn").onclick = saveCritiquesToFolder;
$("adjInput").oninput = () => localStorage.setItem("critique-adjudicator", $("adjInput").value);
$("sessionSelect").onchange = (e) => { sessionFilter = e.target.value; render(); };
$("searchInput").oninput = (e) => { search = e.target.value; render(); };
let scoreTimer = 0;
$("scoreInput").oninput = (e) => {
  const c = byKey(selected);
  if (!c) return;
  c.score = e.target.value.trim();
  clearTimeout(scoreTimer);
  scoreTimer = setTimeout(() => { saveProgram(); render(); autoSaveScores(); }, 600);
};
$("scoreInput").onkeydown = (e) => { if (e.key === "Enter") { e.target.blur(); selectNext(); } };
navigator.mediaDevices?.addEventListener?.("devicechange", listMics);
window.addEventListener("beforeunload", (e) => { if (critique || backup) e.preventDefault(); });
document.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLButtonElement) return;
  if (e.code === "Space") { e.preventDefault(); if (critique) stopCritique(); else startCritique(); }
});

(async function start() {
  try {
    storageFolder = (await reqValue((await db()).transaction("meta").objectStore("meta").get("folder"))) ?? null;
    if (storageFolder) await folderAllowed(false);
  } catch { storageFolder = null; }
  // Each time the recorder opens, confirm where the critiques will be saved.
  folderPrompt = true;
  try { $("adjInput").value = localStorage.getItem("critique-adjudicator") ?? ""; } catch { /* fine */ }
  try {
    const d = await db();
    const t = d.transaction(["meta", "recordings"], "readonly");
    const [program, recs] = await Promise.all([reqValue(t.objectStore("meta").get("program")), reqValue(t.objectStore("recordings").getAll())]);
    if (program) ({ listName, competitors, sessions } = program);
    recordings = recs;
    // Anything still marked "recording" was cut off (closed tab, crash, flat battery): keep what was saved.
    const cut = recordings.filter((r) => r.status === "recording");
    for (const r of cut) {
      const chunks = await recordingChunks(r.id);
      if (!chunks.length) { await deleteRecording(r.id); continue; }
      r.status = "saved";
      r.recovered = true;
      await putRecording(r);
    }
    if (cut.some((r) => r.kind === "backup")) {
      backupAlert = "The backup recording stopped when the recorder closed. What was recorded is saved. Tap Start backup to carry on.";
    }
    if (cut.length) notice(`Recovered ${cut.length} recording${cut.length === 1 ? "" : "s"} that ${cut.length === 1 ? "was" : "were"} cut off when the recorder closed. Listen to check ${cut.length === 1 ? "it" : "them"}.`, "ok");
    selected = competitors.find((c) => !c.scratched && !latestFor(c.key))?.key ?? competitors[0]?.key ?? null;
  } catch {
    notice("This browser can't save recordings on the device (private browsing?). Use a normal window.", "error");
  }
  if (!mimeType && typeof MediaRecorder === "undefined") notice("This browser can't record. Use Chrome or Edge on Windows, or Safari on an iPad.", "error");
  await listMics().catch(() => {});
  render();
  showStorage();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/critique/sw.js", { scope: "/critique/" }).catch(() => {});
  }
})();
