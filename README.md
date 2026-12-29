# The Junior Decrypter

An interactive, purple-themed coding & creativity playground designed for 5th graders (ages 9+) and beginners to explore how computers, signals, passwords, and vector animations work.

**Live Production App:** [https://the-junior-decrypter.vercel.app](https://the-junior-decrypter.vercel.app)

## Active Modules

- **Learn Binary (`/binary`)** _(shared `LessonLayout`)_:
  - Interactive 8-bit ON/OFF switchboard (`128` down to `1`, keyboard keys `1–8`) with live addition breakdown and binary pill.
  - Three modes (`1. Explore`, `2. Make`, `3. Decode`), Byte Help modal with rotating fun facts, and collapsed `More` panel for direct inputs, presets, difficulty tiers, and 60s timer.
- **Learn Morse Code (`/morse`)** _(shared `LessonLayout`)_:
  - Large **Dot (`•`)**, **Dash (`—`)**, and **Play** controls paired with a flashing beacon lamp and Web Audio API beep synthesizer (`Slow`, `Learner`, `Fast`, mute toggle).
  - Interactive branching SVG tree (`A–Z` from `★ START`) highlighting only the active path, plus `0–9` digits, history, and word/raw signal inputs inside `More`.
- **Password Labs (`/password-labs`)** _(shared `LessonLayout`)_:
  - Client-side **Hacker Crack Clock** estimating crack time against 100 billion guesses/sec, entropy bits, character ingredients (`12+ chars`, `a-z`, `A-Z`, `0-9`, `!@#`), and trap warnings (leetspeak, keyboard rows, sequences).
  - Guided passphrase builders, "Spot the Trap" Decode challenges, famous trap presets, and recent tests in `More`.
- **Simple Paint Panel (`/paint-studio`)** _(full-viewport vector & animation studio)_:
  - **Vector Canvas & Draggable Control Bar:** Every stroke, shape, sticker, text, or imported image is an independent vector object supporting move, resize, rotate, duplicate, group/ungroup, and double-click picking inside groups; Control Bar starts at bottom center, turns vertical near left/right edges, clamps inside viewport, and includes `Reset Bar`.
  - **Tools Panel (`Draw`, `Shapes`, `Edit`, `Extras`):** Brush, pencil, whole-stroke eraser, closed-shape fill bucket, color picker, line, arrow, box, circle, star, polygon (`3–10` sides), select, lasso, move/resize/rotate, duplicate/group/ungroup, text, stickers, image import, rainbow/glow/dotted brushes, plus hover and touch long-press preview cards.
  - **PowerPoint-Style Animation Panel & Motion Paths:** Numbered timeline with object thumbnails, `On click` / `With previous` / `After previous`, duration & delay, drag-to-reorder, combined effects (`Fade In`, `Fade Out`, `Grow`, `Shrink`, `Move Path`), ready-made (`Line`, `Arc`, `Loop`, `Zigzag`) / Bezier Pen / Freehand motion paths with editable handles & `START`/`END` markers.
  - **Output:** Full-screen presentation mode with click-to-advance `"On click"` cues, WebM/MP4 video download (`MediaRecorder`), IndexedDB autosave, and reusable `.paintanim.json` project files.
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

- **`vercel.json`**: Rewrites all routes (`/(.*)`) to `/index.html` so direct links and refreshes on `/binary`, `/morse`, `/password-labs`, and `/paint-studio` work cleanly.
- **`.vercelignore`**: Excludes `node_modules`, `dist`, `.playwright-browsers`, test artifacts, and documentation during CLI uploads.
- **Project Settings**: Framework preset `Vite`, Node.js `22.x`, Build command `npm run build`, Output directory `dist`.

To redeploy updates to production via Vercel CLI:

```bash
source scripts/local-env.sh
npx vercel --prod --yes
```
