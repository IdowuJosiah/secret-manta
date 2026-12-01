# Secret Santa

A small Next.js (App Router) app for drawing Secret Santa names. Everything runs in the browser: nothing is stored or sent to a server.

- Add participants, optionally mark pairs who can't draw each other (e.g. couples).
- Draw: nobody gets themselves or an excluded person. Impossible setups are detected.
- Reveal by passing the device around, or copy a private per-person link (`/reveal#...`).

Note: private links obfuscate the match (base64), they aren't encrypted. Fine for a friendly gift swap.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # draw logic tests (Node 22+)
npm run build
```
