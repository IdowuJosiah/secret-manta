"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { decodeLink } from "@/lib/draw";

export default function Reveal() {
  const [data, setData] = useState<{ giver: string; receiver: string } | null | undefined>(undefined);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setData(decodeLink(window.location.hash.slice(1)));
  }, []);

  if (data === undefined) return null;
  if (data === null) {
    return (
      <>
        <h1>Hmm…</h1>
        <p className="muted">This link looks broken. Ask the organizer to send it again.</p>
        <Link href="/">Start a new draw</Link>
      </>
    );
  }

  return (
    <>
      <h1>🎁 Hi {data.giver}!</h1>
      <p className="muted">Ready to see who you&apos;re buying a gift for? Make sure nobody&apos;s looking.</p>
      {open ? (
        <div className="reveal">
          <p>You are buying a gift for</p>
          <p className="big">{data.receiver}</p>
          <button onClick={() => setOpen(false)}>Hide</button>
        </div>
      ) : (
        <button className="primary" onClick={() => setOpen(true)}>
          Reveal my match
        </button>
      )}
    </>
  );
}
