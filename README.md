# The Junior Decrypter

An interactive, purple-themed coding playground designed for 5th graders to learn how computers, signals, and secret codes work.

## Prerequisites & Local Environment

This project is pinned to **Node `22.23.5`** (see `.nvmrc` and `.npmrc`) so it stays isolated from other projects on your machine.

Activate the project-local Node version in your current terminal without changing your global `nvm` default:

```bash
cd "/home/ritish/Documents/Creative Projects/The Junior Decrypter"
source scripts/local-env.sh
```

## Install & Run

Install dependencies (first time only):

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Then open the local URL printed by Vite (by default `http://localhost:5173`).

## Verification & Scripts

| Command            | Purpose                                                       |
| ------------------ | ------------------------------------------------------------- |
| `npm run dev`      | Start Vite dev server                                         |
| `npm run build`    | Build production bundle into `dist/`                          |
| `npm run preview`  | Preview the production build locally                          |
| `npm run check`    | Run `typecheck`, `lint`, `format:check`, `test`, and `build`  |
| `npm run test`     | Run Vitest unit and component tests                           |
| `npm run test:e2e` | Run Playwright E2E tests (uses local `.playwright-browsers/`) |
| `npm run format`   | Format files with Prettier                                    |

## Current Modules

- **Learn Binary (`/binary`)**: Interactive 8-bit ON/OFF switchboard (right-to-left place values `1` to `128`), animated computer monitor, decimal/binary input sync, and **Explore**, **Build Number**, and **Decode Binary** modes.
- Upcoming modules (**Morse Code**, **Clock & Compass**, **Logic Gates**, **Typing Lesson**) are gated behind `src/app/featureFlags.ts` and tracked in `KNOWN_GAPS.md`.
