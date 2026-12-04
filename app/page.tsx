"use client";

import { useState } from "react";
import { drawNames, encodeLink, surnameOf, type Assignment, type Participant } from "@/lib/draw";

export default function Home() {
  const [people, setPeople] = useState<Participant[]>([]);
  const [names, setNames] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Assignment[] | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  function addPeople(e: React.FormEvent) {
    e.preventDefault();
    const seen = new Set(people.map((p) => p.name.toLowerCase()));
    const added: Participant[] = [];
    const skipped: string[] = [];
    for (const line of names.split("\n")) {
      const [rawName, ...rest] = line.split(",");
      const n = rawName.trim();
      if (!n) continue;
      if (seen.has(n.toLowerCase())) {
        skipped.push(n);
        continue;
      }
      seen.add(n.toLowerCase());
      // "Name, Family" sets the family explicitly; otherwise guess it from the surname.
      added.push({ name: n, group: rest.join(",").trim() || surnameOf(n), excludes: [] });
    }
    if (added.length) setPeople([...people, ...added]);
    setNames("");
    setError(skipped.length ? `Skipped duplicate${skipped.length > 1 ? "s" : ""}: ${skipped.join(", ")}.` : "");
  }

  function setGroup(n: string, group: string) {
    setPeople(people.map((p) => (p.name === n ? { ...p, group } : p)));
  }

  function remove(n: string) {
    setPeople(
      people.filter((p) => p.name !== n).map((p) => ({ ...p, excludes: p.excludes.filter((x) => x !== n) })),
    );
  }

  // Exclusions are symmetric: if Ann can't draw Bob, Bob can't draw Ann.
  function toggleExclude(a: string, b: string) {
    setPeople(
      people.map((p) => {
        if (p.name !== a && p.name !== b) return p;
        const other = p.name === a ? b : a;
        return {
          ...p,
          excludes: p.excludes.includes(other) ? p.excludes.filter((x) => x !== other) : [...p.excludes, other],
        };
      }),
    );
  }

  function draw() {
    const res = drawNames(people);
    if (!res) {
      setError(
        "No valid draw is possible with these rules. Usually one family is more than half of everyone, or there are too many extra exclusions. Add people from other families or loosen a rule.",
      );
      return;
    }
    setError("");
    setShown(null);
    setResult(res);
  }

  async function copyLink(a: Assignment) {
    const url = `${window.location.origin}/reveal#${encodeLink(a.giver, a.receiver)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(a.giver);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      window.prompt("Copy this private link:", url);
    }
  }

  if (result) {
    const current = result.find((a) => a.giver === shown);
    return (
      <>
        <h1>🎁 Draw complete</h1>
        <p className="muted">
          Pass the device around: each person taps their own name, reads who they got, then hides it. Or copy a private
          link for each person to send them.
        </p>
        <ul className="list">
          {result.map((a) => (
            <li key={a.giver}>
              <button className="name" onClick={() => setShown(shown === a.giver ? null : a.giver)}>
                {a.giver}
              </button>
              <button className="ghost" onClick={() => copyLink(a)}>
                {copied === a.giver ? "Copied!" : "Copy link"}
              </button>
            </li>
          ))}
        </ul>
        {current && (
          <div className="reveal" role="dialog" aria-label="Your Secret Santa match">
            <p>
              <strong>{current.giver}</strong>, you are buying a gift for
            </p>
            <p className="big">{current.receiver}</p>
            <button onClick={() => setShown(null)}>Hide</button>
          </div>
        )}
        <div className="row">
          <button className="ghost" onClick={draw}>
            Redraw
          </button>
          <button className="ghost" onClick={() => setResult(null)}>
            Edit participants
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </>
    );
  }

  return (
    <>
      <h1>🎅 Secret Santa</h1>
      <p className="muted">
        Add everyone taking part, then draw. Nobody will be matched with someone from their own family. Nothing is
        stored or sent anywhere.
      </p>
      <form onSubmit={addPeople}>
        <textarea
          value={names}
          onChange={(e) => setNames(e.target.value)}
          placeholder={"One person per line, e.g.\nAda Okafor\nBen Okafor\nDan Smith, Smith-Lagos"}
          aria-label="Names, one per line"
          rows={4}
        />
        <p className="muted small">
          The family is guessed from the last word of the name. To override it (for example a spouse with a different
          surname), add a comma and the family name after the person: <em>Chi Adeyemi, Okafor</em>. You can also
          change it below.
        </p>
        <button type="submit" disabled={!names.trim()}>
          Add people
        </button>
      </form>
      {error && <p className="error">{error}</p>}

      <datalist id="families">
        {[...new Set(people.map((p) => p.group.trim()).filter(Boolean))].map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>

      <ul className="list">
        {people.map((p) => (
          <li key={p.name} className="person">
            <div className="row between">
              <span>{p.name}</span>
              <div className="row between">
                <input
                  className="family"
                  list="families"
                  value={p.group}
                  onChange={(e) => setGroup(p.name, e.target.value)}
                  placeholder="Family"
                  aria-label={`${p.name}'s family`}
                />
                <button className="ghost" onClick={() => remove(p.name)} aria-label={`Remove ${p.name}`}>
                  ✕
                </button>
              </div>
            </div>
            {people.length > 2 && (
              <details>
                <summary className="muted small">
                  Also can&apos;t draw{p.excludes.length ? ` (${p.excludes.length})` : ""}
                </summary>
                <div className="chips" aria-label={`${p.name} cannot draw`}>
                  {people
                    .filter((o) => o.name !== p.name)
                    .map((o) => (
                      <button
                        key={o.name}
                        className={p.excludes.includes(o.name) ? "chip on" : "chip"}
                        onClick={() => toggleExclude(p.name, o.name)}
                      >
                        {o.name}
                      </button>
                    ))}
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>

      <button className="primary" disabled={people.length < 3} onClick={draw}>
        Draw names
      </button>
      {people.length < 3 && <p className="muted small">Add at least 3 people.</p>}
    </>
  );
}
