# The Junior Decrypter

An interactive, purple-themed coding playground designed for 5th graders to learn how computers, signals, and secret codes work.

**Live Production App:** [https://the-junior-decrypter.vercel.app](https://the-junior-decrypter.vercel.app)

## Modules

- **Learn Binary (`/binary`)**:
  - Interactive 8-bit ON/OFF switchboard (`1` to `128` right-to-left) synced live with the animated `BYTE-OS MONITOR`.
  - Unified top Explainer Panel with mode instructions and rotating fun facts.
  - Three learning modes right above Controls & Challenges with hover/focus explanations:
    1. **Explore Mode** — free play with decimal (`0–255`), binary inputs, and keyboard shortcuts (`1–8`, `R`).
    2. **Make Binary Number** — flip switches to build the target decimal number (with hints and optional 60s Speed Mode).
    3. **Decode Binary** — solve both Binary → Decimal and Decimal → Binary challenges.
- **Learn Morse Code (`/morse`)**:
  - Unified top Explainer Panel covering how dots (`•`) and dashes (`—`) work plus auto-refreshing historical & real-world fun facts (1830s–1844 origins, aviation beacons, maritime/radio, and `SOS`).
  - Interactive **Telegraph Keyer** (Dot 1-beat / Dash 3-beat buttons + text/signal input sync) and **Web Audio API beep synthesizer** with mute toggle and adjustable WPM speed (`Slow`, `Learner`, `Fast`).
  - **MORSE-OS TELEGRAPH** monitor displaying Morse output for inserted characters, synchronized flashing beacon lamp, and a **live incoming feed of lines**.
  - Interactive **Receive Morse Chart** (`A–Z` branching tree from ★ START + `0–9` digits) and bottom **Live Code Generator Diagram** showing step-by-step how each letter builds from ★.
- **Upcoming Modules**: **Clock & Compass**, **Logic Gates**, and **Typing Lesson** remain gated in `src/app/featureFlags.ts` and tracked in `KNOWN_GAPS.md`.

## Prerequisites & Local Environment

This project is pinned to **Node `22.23.5`** (see `.nvmrc` and `.npmrc` with `engine-strict=true`) so it stays isolated from other projects on your machine.

Activate the project-local Node version in your current terminal:

```bash
cd "/home/ritish/Documents/Creative Projects/The Junior Decrypter"
source scripts/local-env.sh
```

## Install, Run & Verify

```bash
npm install
npm run dev       # Start Vite dev server (default: http://localhost:5173)
npm run check     # Run tsc --noEmit, eslint, prettier --check, vitest, and vite build
npm run test:e2e  # Run Playwright end-to-end tests
```

## Hosting & Deployment on Vercel

The app is a client-rendered Vite + React SPA (`vite build` → `dist/`) hosted publicly on Vercel:

- **`vercel.json`**: Rewrites all routes (`/(.*)`) to `/index.html` so direct links and refreshes on `/binary` and `/morse` work seamlessly.
- **`.vercelignore`**: Excludes `node_modules`, `dist`, `.playwright-browsers`, test artifacts, and documentation during CLI uploads.
- **Project Settings**: Framework preset `Vite`, Node.js `22.x` (matching `.nvmrc` and `package.json`), Build command `npm run build`, Output directory `dist`.

To redeploy updates to production via Vercel CLI:

```bash
source scripts/local-env.sh
npx vercel --prod
```
