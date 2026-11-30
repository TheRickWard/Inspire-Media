// Critique recorder: the parts that don't touch the screen (reading the
// program CSV, naming recordings, building the export zip). Plain JavaScript
// so it runs offline straight from /critique/ with no build step, and is
// tested in tests/critique-recorder.test.ts.

/** Split CSV text into rows of cells (handles quotes, commas and new lines inside quotes). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

const norm = (h) => h.toLowerCase().replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();
const COLUMNS = {
  item: ["item", "item no", "item number", "item #", "itemno"],
  section: ["section", "section no", "section number", "section code", "sec"],
  sectionName: ["section name", "section title", "category"],
  session: ["session", "day", "session name"],
  performer: ["performer", "name", "competitor", "dancer", "performer name", "competitor name"],
  studio: ["studio", "school", "studio name", "dance school"],
  status: ["status"],
};

/**
 * Read the portal's program download (organiser > competition > "Download program CSV")
 * or a similar spreadsheet into the recorder's competitor list, in running order.
 * Only names, item numbers, sections and sessions are kept (no birth dates or contacts).
 * Returns { competitors, sessions } or throws an Error with a plain message.
 */
export function programFromCsv(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("That file has no competitors in it.");
  const headers = rows[0].map(norm);
  const col = {};
  for (const [key, names] of Object.entries(COLUMNS)) {
    const i = headers.findIndex((h) => names.includes(h));
    if (i !== -1) col[key] = i;
  }
  if (col.performer == null) {
    throw new Error("Couldn't find a Performer column. Use the program CSV downloaded from the portal.");
  }
  const get = (r, key) => (col[key] == null ? "" : (r[col[key]] ?? "").trim());
  const competitors = [];
  rows.slice(1).forEach((r, i) => {
    const performer = get(r, "performer");
    if (!performer) return;
    const code = get(r, "section");
    const name = get(r, "sectionName");
    competitors.push({
      key: `p${i + 1}`,
      pos: competitors.length,
      item: get(r, "item").toUpperCase(),
      performer,
      studio: get(r, "studio"),
      section: [code, name].filter(Boolean).join(" "),
      session: get(r, "session"),
      scratched: /^scratch/i.test(get(r, "status")),
      late: false,
    });
  });
  if (competitors.length === 0) throw new Error("That file has no competitors in it.");
  const sessions = [...new Set(competitors.map((c) => c.session).filter(Boolean))];
  return { competitors, sessions };
}

/** File extension for a recording type: Chrome/Edge record WebM, iPad/Safari record M4A. */
export function extensionFor(mimeType) {
  const m = (mimeType ?? "").toLowerCase();
  if (m.includes("mp4") || m.includes("m4a") || m.includes("aac")) return "m4a";
  if (m.includes("ogg")) return "ogg";
  if (m.includes("wav")) return "wav";
  return "webm";
}

/** The best recording type this browser offers (smallest files the portal accepts). */
export function pickMimeType(isSupported) {
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4;codecs=mp4a.40.2", "audio/mp4"]) {
    if (isSupported(t)) return t;
  }
  return "";
}

const clean = (s) =>
  String(s ?? "").replace(/&/g, " and ").replace(/[\\/:*?"<>|\u0000-\u001f%]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Name an exported recording so the portal's bulk upload files it to the right
 * entry by the item number at the start, with the section at the end:
 * "12A - Jane Jones - S1 Jazz Solo 10 and Under.webm".
 * With no item number (e.g. a late competitor not yet numbered): "No item number - Jane Jones.webm",
 * which the organiser adds by hand with "Add critique".
 */
export function recordingFileName(competitor, ext) {
  const who = clean(competitor.performer).slice(0, 80) || "Competitor";
  const item = clean(competitor.item);
  const section = clean(competitor.section).slice(0, 80);
  return [item || "No item number", who, section].filter(Boolean).join(" - ") + `.${ext}`;
}

/** Name a backup recording by when it started: "Backup - 2026-11-30 9.05am.webm". */
export function backupFileName(started, ext) {
  const d = started;
  const h = d.getHours();
  const time = `${h % 12 || 12}.${String(d.getMinutes()).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return `Backup - ${date} ${time}.${ext}`;
}

/** Make names unique inside one zip: a second "12A - Jane.webm" becomes "12A - Jane (2).webm". */
export function uniqueNames(names) {
  const seen = new Map();
  return names.map((n) => {
    const count = (seen.get(n.toLowerCase()) ?? 0) + 1;
    seen.set(n.toLowerCase(), count);
    if (count === 1) return n;
    const dot = n.lastIndexOf(".");
    return dot > 0 ? `${n.slice(0, dot)} (${count})${n.slice(dot)}` : `${n} (${count})`;
  });
}

/** "1:05" from seconds. */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "–:––";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60));
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm.padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
}

/** Microphone loudness from 0 to 1, from the analyser's waveform bytes (128 = silence). */
export function levelFromBytes(bytes) {
  let sum = 0;
  for (let i = 0; i < bytes.length; i++) {
    const v = (bytes[i] - 128) / 128;
    sum += v * v;
  }
  const rms = Math.sqrt(sum / Math.max(1, bytes.length));
  // Speech sits around 0.05–0.3 RMS; stretch it so normal talking fills most of the bar.
  return Math.min(1, Math.sqrt(rms) * 1.4);
}

// ---------- Zip writer (no compression; recordings don't shrink) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Build a zip from [{ name, data: Uint8Array }]. Returns byte chunks for `new Blob(chunks)`. */
export function buildZip(files, now = new Date()) {
  const enc = new TextEncoder();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((Math.max(now.getFullYear(), 1980) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const size = f.data.length;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, size, true);
    local.setUint32(22, size, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, f.data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(12, time, true);
    cen.setUint16(14, date, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, size, true);
    cen.setUint32(24, size, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + size;
  }
  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return [...chunks, ...central, new Uint8Array(end.buffer)];
}

/** A scores spreadsheet for the organiser: Item, Performer, Section, Score, Recorded. */
export function scoresCsv(competitors, adjudicator = "") {
  const q = (v) => {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [["Item", "Performer", "Section", "Session", "Score", "Critique recorded", "Adjudicator"].join(",")];
  for (const c of competitors) {
    if (c.score == null || c.score === "") {
      if (!c.recorded) continue;
    }
    lines.push([c.item, c.performer, c.section, c.session, c.score ?? "", c.recorded ? "Yes" : "No", adjudicator].map(q).join(","));
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}
