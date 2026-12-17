# PowerCut Sync — Architecture & Plan

## Architecture
- **Monorepo**: npm workspaces with `/client` and `/server`, strict TypeScript.
- **Client (`/client`)**: React + Vite + installable PWA (`vite-plugin-pwa`).
  - **Local CRDT**: `Y.Doc` per sync workspace, persisted locally via `y-indexeddb`.
  - **Editor**: CodeMirror 6 bound to `Y.Text` via `y-codemirror.next`.
  - **Sync**: `@hocuspocus/provider` over WebSocket, toggled by online state and the "Power cut" demo switch.
- **Server (`/server`)**: Node + `@hocuspocus/server` + `@hocuspocus/extension-sqlite`.
  - Authenticates connections using a long random sync code (min 24 chars, `[A-Za-z0-9_-]`); rejects invalid/empty codes.
  - Persists Yjs updates per document (`syncCode`) in SQLite.

## Data Model (`Y.Doc`)
- **`notes` (`Y.Map<Y.Map>`)**: keyed by `noteId` (UUID).
  - Fields: `id` (string), `title` (string), `content` (`Y.Text`), `createdAt` (number), `updatedAt` (number), `deleted` (boolean).
  - **Delete vs. Edit**: Tombstone (`deleted: true`) hides the note on all synced devices while preserving concurrent `Y.Text` edits inside the CRDT.
- **`todos` (`Y.Map<Y.Map>`)**: keyed by `todoId` (UUID).
  - Fields: `id` (string), `text` (string), `completed` (boolean), `order` (number, fractional index), `createdAt` (number).
  - **Sort order**: `order` ascending, tie-broken by `id` ascending. Updating `order` avoids `Y.Array` delete+insert, so concurrent complete/edit + reorder never lose data and always converge.

## File Tree
```text
powercut-sync/
├── package.json              # npm workspaces (client, server), root scripts
├── tsconfig.base.json        # shared strict TS config
├── PLAN.md
├── PROGRESS.md
├── README.md
├── client/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts        # Vite + PWA manifest/service worker
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css         # Responsive layout + dark mode
│       ├── sync/
│       │   ├── docStore.ts   # Y.Doc, y-indexeddb, HocuspocusProvider, power-cut toggle
│       │   └── syncCode.ts   # Generate & validate long random sync codes
│       ├── components/
│       │   ├── Header.tsx    # Status badge, Power Cut button, Pairing modal trigger
│       │   ├── NotesPanel.tsx
│       │   ├── NoteEditor.tsx# CodeMirror 6 + y-codemirror.next
│       │   ├── TodosPanel.tsx
│       │   └── PairingModal.tsx
│       └── test/             # Vitest unit/CRDT merge tests
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts          # Hocuspocus server + SQLite + sync code validation
│       ├── auth.ts           # Sync code format & verification
│       └── test/             # Vitest server auth/sync tests
└── e2e/                      # Playwright multi-client & offline reload tests
```

## Milestones
- **M1**: Workspace setup, local React + Yjs + CodeMirror 6 notes & to-dos app.
- **M2**: `y-indexeddb` offline persistence + PWA manifest/SW + browser verification.
- **M3**: Hocuspocus + SQLite server, pairing code auth, status indicator, Power Cut button + browser verification.
- **M4**: Vitest CRDT & server tests + Playwright E2E tests (concurrent note merge, todo merge, delete-vs-edit, offline reload).
- **M5**: Responsive/dark-mode/a11y polish, README.md, final verification.
