import { test } from "node:test";
import assert from "node:assert/strict";
import { drawNames, encodeLink, decodeLink, surnameOf } from "./draw.ts";

const p = (name: string, group = "", excludes: string[] = []) => ({ name, group, excludes });

test("everyone gives and receives exactly once, never to self or excluded", () => {
  const people = [p("Ann", "", ["Bob"]), p("Bob", "", ["Ann"]), p("Cy"), p("Di"), p("Ed")];
  for (let i = 0; i < 200; i++) {
    const res = drawNames(people)!;
    assert.equal(res.length, 5);
    assert.equal(new Set(res.map((a) => a.giver)).size, 5);
    assert.equal(new Set(res.map((a) => a.receiver)).size, 5);
    for (const a of res) {
      const giver = people.find((x) => x.name === a.giver)!;
      assert.notEqual(a.giver, a.receiver);
      assert.ok(!giver.excludes.includes(a.receiver));
    }
  }
});

test("nobody draws someone from their own family group (case-insensitive)", () => {
  const people = [
    p("Ada Okafor", "Okafor"),
    p("Ben Okafor", "okafor"),
    p("Chi Okafor", "Okafor "),
    p("Dan Smith", "Smith"),
    p("Eve Smith", "Smith"),
    p("Fay Smith-Okafor", "Smith"),
    p("Gus Lee", "Lee"),
    p("Hal Park", ""),
  ];
  const group = (n: string) => people.find((x) => x.name === n)!.group.trim().toLowerCase();
  for (let i = 0; i < 300; i++) {
    const res = drawNames(people)!;
    assert.equal(res.length, people.length);
    assert.equal(new Set(res.map((a) => a.receiver)).size, people.length);
    for (const a of res) {
      assert.notEqual(a.giver, a.receiver);
      if (group(a.giver) !== "") assert.notEqual(group(a.giver), group(a.receiver));
    }
  }
});

test("people with no group can still draw each other", () => {
  assert.ok(drawNames([p("A"), p("B"), p("C")]));
});

test("returns null when impossible", () => {
  assert.equal(drawNames([p("Solo")]), null);
  assert.equal(drawNames([p("A", "", ["B"]), p("B")]), null);
  // One family is more than half of everyone: can't be satisfied.
  assert.equal(drawNames([p("A1", "A"), p("A2", "A"), p("A3", "A"), p("B1", "B")]), null);
});

test("surnameOf", () => {
  assert.equal(surnameOf("Ada Okafor"), "Okafor");
  assert.equal(surnameOf("  Ada   Marie  Okafor "), "Okafor");
  assert.equal(surnameOf("Ada"), "");
});

test("link round-trips, including unicode", () => {
  const t = encodeLink("Zoë 🎅", "Müller");
  assert.deepEqual(decodeLink(t), { giver: "Zoë 🎅", receiver: "Müller" });
  assert.equal(decodeLink("!!not-valid!!"), null);
});
