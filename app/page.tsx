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
      setError("No valid draw with these rules. One family may be more than half of everyone.");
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
      <div className="page">
        <header className="top">
          <h1>Secret Santa</h1>
          <div className="actions">
            <button className="ghost" onClick={draw}>
              Redraw
            </button>
            <button className="ghost" onClick={() => setResult(null)}>
              Edit people
            </button>
          </div>
        </header>
        <div className="grid">
          <section className="card">
            <h2>Tap your name</h2>
            <ul className="list">
              {result.map((a) => (
                <li key={a.giver} className={shown === a.giver ? "active" : ""}>
                  <button className="name" onClick={() => setShown(shown === a.giver ? null : a.giver)}>
                    {a.giver}
                  </button>
                  <button className="ghost small-btn" onClick={() => copyLink(a)}>
                    {copied === a.giver ? "Copied" : "Copy link"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="card reveal-card" aria-live="polite">
            {current ? (
              <div className="reveal">
                <p className="label">{current.giver}, you&apos;re buying for</p>
                <p className="big">{current.receiver}</p>
                <button onClick={() => setShown(null)}>Hide</button>
              </div>
            ) : (
              <p className="empty">Select a name to see a match</p>
            )}
          </section>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  const families = [...new Set(people.map((p) => p.group.trim()).filter(Boolean))];

  return (
    <div className="page">
      <header className="top">
        <h1>Secret Santa</h1>
      </header>
      <div className="grid">
        <section className="card">
          <h2>Add people</h2>
          <form onSubmit={addPeople}>
            <textarea
              value={names}
              onChange={(e) => setNames(e.target.value)}
              placeholder={"One name per line\nAda Okafor\nBen Okafor\nChi Adeyemi, Okafor"}
              aria-label="Names, one per line"
              rows={7}
            />
            <p className="hint">Family comes from the surname. To change it, add a comma: Chi Adeyemi, Okafor</p>
            <button type="submit" className="primary" disabled={!names.trim()}>
              Add
            </button>
          </form>
          {error && <p className="error">{error}</p>}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>
              People <span className="count">{people.length}</span>
            </h2>
            <button className="primary" disabled={people.length < 3} onClick={draw}>
              Draw names
            </button>
          </div>

          <datalist id="families">
            {families.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>

          {people.length === 0 ? (
            <p className="empty">Nobody yet</p>
          ) : (
            <ul className="list">
              {people.map((p) => (
                <li key={p.name} className="person">
                  <div className="person-row">
                    <span className="person-name">{p.name}</span>
                    <input
                      className="family"
                      list="families"
                      value={p.group}
                      onChange={(e) => setGroup(p.name, e.target.value)}
                      placeholder="Family"
                      aria-label={`${p.name}'s family`}
                    />
                    <button className="icon" onClick={() => remove(p.name)} aria-label={`Remove ${p.name}`}>
                      ✕
                    </button>
                  </div>
                  {people.length > 2 && (
                    <details>
                      <summary>Also can&apos;t draw{p.excludes.length ? ` (${p.excludes.length})` : ""}</summary>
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
          )}
          {people.length > 0 && people.length < 3 && <p className="hint">Add at least 3 people</p>}
        </section>
      </div>
    </div>
  );
}
