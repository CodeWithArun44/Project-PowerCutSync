# Progress

## Done
- **Setup**: Created `PLAN.md`, initialized npm workspaces (`/client`, `/server`), strict TypeScript config, `.gitignore`, and git repo.
- **M1 (Local App)**:
  - Implemented Yjs CRDT data store (`client/src/sync/docStore.ts`) with notes (`Y.Map` + `Y.Text` + tombstone delete) and to-dos (`Y.Map` + fractional index ordering).
  - Implemented sync code generator/validator (`client/src/sync/syncCode.ts`).
  - Built React UI (`Header`, `NotesPanel`, `NoteEditor` with CodeMirror 6 + `y-codemirror.next`, `TodosPanel`, responsive CSS + dark mode).
- **M2 (Offline Storage & PWA)**:
  - Added `y-indexeddb` (`IndexeddbPersistence`) keyed per sync code so notes and to-dos persist across reloads.
  - Added `vite-plugin-pwa` with `icon.svg`, `manifest.webmanifest`, and Workbox precache service worker (`sw.js`).
- **M3 (Sync Server & Pairing)**:
  - Built Node + Hocuspocus + SQLite sync server (`server/src/index.ts`, `server/src/auth.ts`) that validates 24+ char URL-safe sync codes and rejects invalid/mismatched codes.
  - Wired `@hocuspocus/provider` in `client/src/App.tsx` with live `Offline / Syncing / Synced` status, `Power Cut` disconnect/restore toggle, `navigator.onLine` handling, and `PairingModal`.
- **M4 (Tests)**:
  - Expanded `client/src/test/docStore.test.ts` (5 tests: local CRUD, concurrent note merge, concurrent to-do add/complete/reorder convergence, delete-vs-edit tombstone behavior).
  - Expanded `server/src/index.test.ts` (4 tests: sync code auth validation, rejection, and Hocuspocus + SQLite server lifecycle).
  - Added Playwright E2E suite (`e2e/sync.spec.ts`, 4 tests): two-client offline note merge, concurrent to-do convergence, delete-vs-edit, offline reload persistence, and invalid pairing code rejection.
- **M5 (Polish & Docs)**:
  - Added auto-focus on pairing modal open for keyboard accessibility.
  - Wrote comprehensive `README.md` (problem, Mermaid architecture diagram, CRDT merging explanation, setup, demo script, limitations, next steps).

## Next
- **M6 (Final Run & Verification)**: Run full build, Vitest, and Playwright E2E tests, then start `npm run dev` and leave the app running.

## Known Issues
- `C:\Program Files\nodejs` is added to `PATH` per command in this shell; `npm.cmd` is used instead of `npm.ps1` due to PowerShell execution policy.
- `chrome_devtools` MCP server is not available to the `browser` subagent; Playwright Chromium is used for all browser verification.
