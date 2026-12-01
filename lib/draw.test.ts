import { test } from "node:test";
import assert from "node:assert/strict";
import { drawNames, encodeLink, decodeLink } from "./draw.ts";

test("everyone gives and receives exactly once, never to self or excluded", () => {
  const people = [
    { name: "Ann", excludes: ["Bob"] },
    { name: "Bob", excludes: ["Ann"] },
    { name: "Cy", excludes: [] },
    { name: "Di", excludes: [] },
    { name: "Ed", excludes: [] },
  ];
  for (let i = 0; i < 200; i++) {
    const res = drawNames(people)!;
    assert.equal(res.length, 5);
    assert.equal(new Set(res.map((a) => a.giver)).size, 5);
    assert.equal(new Set(res.map((a) => a.receiver)).size, 5);
    for (const a of res) {
      const p = people.find((x) => x.name === a.giver)!;
      assert.notEqual(a.giver, a.receiver);
      assert.ok(!p.excludes.includes(a.receiver));
    }
  }
});

test("returns null when impossible", () => {
  assert.equal(drawNames([{ name: "Solo", excludes: [] }]), null);
  assert.equal(
    drawNames([
      { name: "A", excludes: ["B"] },
      { name: "B", excludes: [] },
    ]),
    null,
  );
});

test("link round-trips, including unicode", () => {
  const t = encodeLink("Zoë 🎅", "Müller");
  assert.deepEqual(decodeLink(t), { giver: "Zoë 🎅", receiver: "Müller" });
  assert.equal(decodeLink("!!not-valid!!"), null);
});
