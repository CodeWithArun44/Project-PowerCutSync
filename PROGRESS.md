# Progress

## Done
- **Setup**: Created `PLAN.md`, initialized npm workspaces (`/client`, `/server`), strict TypeScript config, `.gitignore`, and git repo.
- **M1 (Local App)**:
  - Implemented Yjs CRDT data store (`client/src/sync/docStore.ts`) with notes (`Y.Map` + `Y.Text` + tombstone delete) and to-dos (`Y.Map` + fractional index ordering).
  - Implemented sync code generator/validator (`client/src/sync/syncCode.ts`).
  - Built React UI (`Header`, `NotesPanel`, `NoteEditor` with CodeMirror 6 + `y-codemirror.next`, `TodosPanel`, responsive CSS + dark mode).
  - Verified `npm run typecheck` and `npm run test` (client 2 tests, server 1 test) pass.

## Next
- **M2 (Offline Storage & PWA)**: Add `y-indexeddb` persistence, `vite-plugin-pwa` manifest/service worker, and verify offline reload in browser.

## Known Issues
- `C:\Program Files\nodejs` is added to `PATH` per command in this shell; `npm.cmd` is used instead of `npm.ps1` due to PowerShell execution policy.
