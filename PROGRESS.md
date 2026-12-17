# Progress

## Done
- **Setup**: Created `PLAN.md`, initialized npm workspaces (`/client`, `/server`), strict TypeScript config, `.gitignore`, and git repo.
- **M1 (Local App)**:
  - Implemented Yjs CRDT data store (`client/src/sync/docStore.ts`) with notes (`Y.Map` + `Y.Text` + tombstone delete) and to-dos (`Y.Map` + fractional index ordering).
  - Implemented sync code generator/validator (`client/src/sync/syncCode.ts`).
  - Built React UI (`Header`, `NotesPanel`, `NoteEditor` with CodeMirror 6 + `y-codemirror.next`, `TodosPanel`, responsive CSS + dark mode).
  - Verified `npm run typecheck` and `npm run test` (client 2 tests, server 1 test) pass.
- **M2 (Offline Storage & PWA)**:
  - Added `y-indexeddb` (`IndexeddbPersistence`) keyed per sync code so notes and to-dos persist across reloads.
  - Added `vite-plugin-pwa` with `icon.svg`, `manifest.webmanifest`, and Workbox precache service worker (`sw.js`).
  - Verified `npm run typecheck`, `npm run build`, and `npm run test` pass.

## Next
- **M3 (Sync Server & Pairing)**: Build Hocuspocus server with SQLite extension, sync code authentication, `@hocuspocus/provider` client sync, Pairing modal, live status indicator, and Power Cut toggle.

## Known Issues
- `C:\Program Files\nodejs` is added to `PATH` per command in this shell; `npm.cmd` is used instead of `npm.ps1` due to PowerShell execution policy.
- `chrome_devtools` MCP server is not available to the `browser` subagent; Playwright headless browser will be used in M4/M6 to verify live browser behavior.
