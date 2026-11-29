import { test } from "node:test";
import assert from "node:assert/strict";
import { isGroupSection } from "../src/lib/entries.ts";

test("group and troupe sections are recognised by name", () => {
  for (const name of ["Jazz Group 12 & Under", "Contemporary Troupe", "Hip Hop Groups Open", "TROUPE - Lyrical"]) assert.equal(isGroupSection(name), true, name);
  for (const name of ["Jazz Solo 10 & Under", "Tap Duo/Trio", "Groupie Dance", "Troupers Showcase"]) assert.equal(isGroupSection(name), false, name);
});
