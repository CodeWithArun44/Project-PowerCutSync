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
  - Verified `npm run typecheck`, `npm run build`, and `npm run test` (client 2 tests, server 3 tests) pass.

## Next
- **M4 (Tests)**: Write comprehensive Vitest CRDT & server WebSocket integration tests plus Playwright E2E tests (concurrent note merge, concurrent to-do merge, delete-vs-edit, offline reload, pairing rejection).

## Known Issues
- `C:\Program Files\nodejs` is added to `PATH` per command in this shell; `npm.cmd` is used instead of `npm.ps1` due to PowerShell execution policy.
- `chrome_devtools` MCP server is not available to the `browser` subagent; Playwright headless browser will be used in M4/M6 to verify live browser behavior.
