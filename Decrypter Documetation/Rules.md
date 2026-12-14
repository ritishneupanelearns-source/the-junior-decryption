# Engineering rules

## Before coding
- Check official docs for current stable versions and non-deprecated
  APIs. List your choices with reasons, then pin them.
- Propose the plan and folder structure. Wait for approval.

## Stack
React, TypeScript (strict), Vite, Redux Toolkit, ESLint, Prettier,
Vitest, Playwright. Ask before adding any other dependency.

## Structure
src/app        store, routes, providers, module registry
src/features   one folder per feature: logic, hooks, slice,
               components, tests, index.ts
src/shared     reusable UI, hooks, theme, text, error handling

## Design
- Logic is pure and never imports React.
- Components render; hooks coordinate; slices hold shared state.
- Import other features only through their index.ts.
- Prefer lookup maps, registries and early returns over else-if chains.
- Prefer composition over inheritance. One responsibility per file.
- Add an abstraction only when it removes real duplication.

## React and Redux
- Use function components and custom hooks.
- Don't use effects for values that can be calculated during render.
- Use createSlice, selectors and typed hooks. Keep local state local.
- Never store derived data.

## Completeness
- Build one feature end to end before starting the next.
- A feature is done only with loading, empty and error states,
  instructions, keyboard and touch support, and tests.
- No fake data, empty handlers or silent catch blocks.
- Unfinished work stays hidden behind a feature flag, gets a
  `TODO(ID): what is missing` comment and an entry in KNOWN_GAPS.md.
- Comments explain why, not what.

## Verification
- `npm run check` runs type check, lint, tests and build.
- Run it after every task and show the output.
- Never disable a rule or delete a test to make it pass.
- Report what is done, what isn't and what you couldn't verify.