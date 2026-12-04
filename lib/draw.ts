export type Participant = {
  name: string;
  /** Family / household label. People with the same non-empty group never draw each other. */
  group: string;
  /** Extra one-off pairs (by name) who can't draw each other. */
  excludes: string[];
};
export type Assignment = { giver: string; receiver: string };

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const norm = (g: string) => g.trim().toLowerCase();

/** Best-guess family label from a full name: the last word, if there are at least two. */
export function surnameOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2 ? parts[parts.length - 1] : "";
}

/**
 * Random Secret Santa draw. Nobody draws themselves, anyone in their
 * `excludes` list, or anyone in the same family `group`. Uses randomized backtracking, so every valid draw is
 * reachable and impossible setups are detected (returns null).
 */
export function drawNames(people: Participant[]): Assignment[] | null {
  const names = people.map((p) => p.name);
  const banned = new Map(
    people.map((p) => {
      const sameFamily = people
        .filter((o) => norm(p.group) !== "" && norm(o.group) === norm(p.group))
        .map((o) => o.name);
      return [p.name, new Set([p.name, ...p.excludes, ...sameFamily])];
    }),
  );
  const givers = shuffle(names);
  const used = new Set<string>();
  const result: Assignment[] = [];

  function solve(i: number): boolean {
    if (i === givers.length) return true;
    const giver = givers[i];
    for (const receiver of shuffle(names)) {
      if (used.has(receiver) || banned.get(giver)!.has(receiver)) continue;
      used.add(receiver);
      result.push({ giver, receiver });
      if (solve(i + 1)) return true;
      result.pop();
      used.delete(receiver);
    }
    return false;
  }

  return solve(0) ? result : null;
}

/** Encode one person's assignment into a URL-safe string (obfuscation, not encryption). */
export function encodeLink(giver: string, receiver: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ g: giver, r: receiver }));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeLink(token: string): { giver: string; receiver: string } | null {
  try {
    const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const { g, r } = JSON.parse(new TextDecoder().decode(bytes));
    return typeof g === "string" && typeof r === "string" ? { giver: g, receiver: r } : null;
  } catch {
    return null;
  }
}
