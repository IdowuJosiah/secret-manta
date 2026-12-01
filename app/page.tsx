"use client";

import { useState } from "react";
import { drawNames, encodeLink, type Assignment, type Participant } from "@/lib/draw";

export default function Home() {
  const [people, setPeople] = useState<Participant[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Assignment[] | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  function addPerson(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (people.some((p) => p.name.toLowerCase() === n.toLowerCase())) {
      setError(`"${n}" is already on the list.`);
      return;
    }
    setPeople([...people, { name: n, excludes: [] }]);
    setName("");
    setError("");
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
      setError("No valid draw is possible with these rules. Remove an exclusion or add more people.");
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
      <p className="muted">Add everyone taking part, then draw. Nothing is stored or sent anywhere.</p>
      <form onSubmit={addPerson} className="row">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a name" aria-label="Name" />
        <button type="submit">Add</button>
      </form>
      {error && <p className="error">{error}</p>}

      <ul className="list">
        {people.map((p) => (
          <li key={p.name} className="person">
            <div className="row between">
              <span>{p.name}</span>
              <button className="ghost" onClick={() => remove(p.name)} aria-label={`Remove ${p.name}`}>
                ✕
              </button>
            </div>
            {people.length > 2 && (
              <div className="chips" aria-label={`${p.name} cannot draw`}>
                <span className="muted small">Can&apos;t draw:</span>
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
