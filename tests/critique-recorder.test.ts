import { test } from "node:test";
import assert from "node:assert/strict";
import {
  backupFileName, buildZip, extensionFor, formatTime, levelFromBytes, parseCsv, pickMimeType, programFromCsv, recordingFileName, scoresCsv, uniqueNames,
} from "../public/critique/core.mjs";
import { programToCsv } from "../src/lib/program-csv.ts";
import { critiqueExtension, critiqueFileProblem, itemNumberFromFileName } from "../src/lib/critiques.ts";
import { readZip } from "../src/lib/zip.ts";

const row = (over: Partial<Parameters<typeof programToCsv>[0][number]>) => ({
  position: 1, item_number: "1", section_code: "S1", section_name: "Jazz Solo 10 & Under", session: "Saturday AM",
  performer_name: "Jane Jones", studio_name: "", routine_title: "", genre: "", age_group: "", status: "entered", is_late_entry: false, ...over,
});

test("reads the portal's program download, in running order", () => {
  const csv = programToCsv([
    row({}),
    row({ position: 2, item_number: "2", performer_name: 'Sam "Sammy" Lee, Jr', studio_name: "Starlight" }),
    row({ position: 3, item_number: "3", performer_name: "Mia Chen", status: "scratched", session: "Saturday PM" }),
  ]);
  const { competitors, sessions } = programFromCsv("﻿" + csv);
  assert.equal(competitors.length, 3);
  assert.deepEqual(competitors.map((c) => c.item), ["1", "2", "3"]);
  assert.equal(competitors[1].performer, 'Sam "Sammy" Lee, Jr');
  assert.equal(competitors[1].studio, "Starlight");
  assert.equal(competitors[0].section, "S1 Jazz Solo 10 & Under");
  assert.equal(competitors[2].scratched, true);
  assert.deepEqual(sessions, ["Saturday AM", "Saturday PM"]);
});

test("a spreadsheet without a performer column is refused with a plain message", () => {
  assert.throws(() => programFromCsv("Item,Section\n1,S1\n"), /Performer column/);
  assert.throws(() => programFromCsv("Performer\n"), /no competitors/);
});

test("CSV reader copes with quotes and new lines inside a cell", () => {
  assert.deepEqual(parseCsv('a,"b, c","d ""e"""\r\n"x\ny",z\n'), [["a", "b, c", 'd "e"'], ["x\ny", "z"]]);
});

test("exported recordings are matched back to the entry by the portal's bulk upload", () => {
  const name = recordingFileName({ item: "12A", performer: "Jane / Jones & Co", section: "S1 Jazz Solo 10 & Under" }, "webm");
  assert.equal(name, "12A - Jane Jones and Co - S1 Jazz Solo 10 and Under.webm");
  assert.equal(itemNumberFromFileName(name), "12A");
  assert.equal(critiqueFileProblem(name, 1000), null);
  assert.equal(critiqueExtension(recordingFileName({ item: "7", performer: "Sam", section: "" }, "m4a")), "m4a");
  assert.equal(recordingFileName({ item: "7", performer: "Sam", section: "" }, "m4a"), "7 - Sam.m4a");
  // A late competitor with no number yet is flagged, so the organiser adds it by hand.
  assert.equal(itemNumberFromFileName(recordingFileName({ item: "", performer: "Late Kid", section: "Troupe 12 Item Open" }, "webm")), null);
});

test("recording types: Chrome/Edge give WebM, iPad gives M4A", () => {
  assert.equal(extensionFor("audio/webm;codecs=opus"), "webm");
  assert.equal(extensionFor("audio/mp4"), "m4a");
  assert.equal(pickMimeType((t: string) => t.startsWith("audio/mp4")), "audio/mp4;codecs=mp4a.40.2");
  assert.equal(pickMimeType(() => false), "");
});

test("backups are named by when they started", () => {
  assert.equal(backupFileName(new Date(2026, 10, 30, 9, 5), "webm"), "Backup - 2026-11-30 9.05am.webm");
  assert.equal(backupFileName(new Date(2026, 10, 30, 13, 40), "m4a"), "Backup - 2026-11-30 1.40pm.m4a");
  assert.equal(backupFileName(new Date(2026, 10, 30, 0, 0), "m4a"), "Backup - 2026-11-30 12.00am.m4a");
});

test("names in one zip are made unique", () => {
  assert.deepEqual(uniqueNames(["1 - A.webm", "1 - A.webm", "2 - B.webm"]), ["1 - A.webm", "1 - A (2).webm", "2 - B.webm"]);
});

test("the recorder's zip opens in the portal's bulk upload", async () => {
  const files = [
    { name: "12A - Jane Jones.webm", data: new Uint8Array([1, 2, 3, 4]) },
    { name: "Scores.csv", data: new TextEncoder().encode("Item,Score\n") },
  ];
  const zip = new Blob(buildZip(files) as BlobPart[]);
  const out = await readZip(zip, (n) => !!critiqueExtension(n));
  assert.equal(out.length, 1);
  assert.equal(out[0].name, "12A - Jane Jones.webm");
  assert.deepEqual(new Uint8Array(await out[0].blob.arrayBuffer()), new Uint8Array([1, 2, 3, 4]));
});

test("scores spreadsheet lists scored or recorded competitors", () => {
  const csv = scoresCsv([
    { item: "1", performer: "Jane", section: "S1", session: "", score: "87", recorded: true },
    { item: "2", performer: "Sam, Jr", section: "S1", session: "", score: "", recorded: false },
    { item: "3", performer: "Mia", section: "S1", session: "", score: "", recorded: true },
  ], "Ms Smith");
  const lines = csv.replace(/^﻿/, "").trim().split("\r\n");
  assert.equal(lines.length, 3);
  assert.equal(lines[1], "1,Jane,S1,,87,Yes,Ms Smith");
  assert.equal(lines[2], "3,Mia,S1,,,Yes,Ms Smith");
});

test("time and level helpers", () => {
  assert.equal(formatTime(65), "1:05");
  assert.equal(formatTime(3725), "1:02:05");
  assert.equal(levelFromBytes(new Uint8Array(512).fill(128)), 0);
  assert.ok(levelFromBytes(new Uint8Array(512).map((_, i) => (i % 2 ? 200 : 56))) > 0.9);
});
