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

  return (
    <div className="page center">
      <section className="card reveal-card solo">
        {data === null ? (
          <>
            <h1>Link not working</h1>
            <p className="empty">Ask the organizer to send it again.</p>
            <Link className="linkbtn" href="/">
              Start a new draw
            </Link>
          </>
        ) : open ? (
          <div className="reveal">
            <p className="label">{data.giver}, you&apos;re buying for</p>
            <p className="big">{data.receiver}</p>
            <button onClick={() => setOpen(false)}>Hide</button>
          </div>
        ) : (
          <div className="reveal">
            <h1>Hi {data.giver}</h1>
            <p className="label">Make sure nobody&apos;s looking</p>
            <button className="primary" onClick={() => setOpen(true)}>
              Reveal my match
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
