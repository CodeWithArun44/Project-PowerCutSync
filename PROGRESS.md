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
  - `client/src/test/docStore.test.ts`: 5 Vitest tests passing.
  - `server/src/index.test.ts`: 4 Vitest tests passing.
  - `e2e/sync.spec.ts`: 4 Playwright E2E tests passing.
- **M5 (Polish & Docs)**:
  - Added auto-focus on pairing modal open for keyboard accessibility.
  - Wrote comprehensive `README.md`.
- **M6 (Final Run & Verification)**:
  - Verified clean install (`npm ci --ignore-scripts`), `npm run typecheck`, `npm run build`, `npm test`, and `npm run test:e2e` all pass.
  - Started `npm run dev` (client + server) and left it running.

## Next
- Ready for interactive demo at `http://localhost:5173`.

## Known Issues
- `npm ci` without `--ignore-scripts` fails on `better-sqlite3` native `node-gyp` rebuild on Node 26 without Python/Visual Studio Build Tools; `npm ci --ignore-scripts` succeeds cleanly.
- `C:\Program Files\nodejs` is added to `PATH` per command in this shell; `npm.cmd` is used instead of `npm.ps1` due to PowerShell execution policy.
- `chrome_devtools` MCP server is not available to the `browser` subagent; Playwright Chromium verified all multi-client browser flows.
