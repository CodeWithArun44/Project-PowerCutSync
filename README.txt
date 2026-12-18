================================================================================
POWERCUT SYNC — PURPOSE & THEORY OF OPERATION
================================================================================

1. PURPOSE
--------------------------------------------------------------------------------
Most cloud-backed note and task apps assume a reliable, always-on internet
connection. When connectivity drops—or when two devices edit the same data
while disconnected—traditional apps either lock the editor or fall back to
"last write wins" (LWW), silently overwriting one device's work when it
reconnects.

PowerCut Sync is an offline-first notes and to-do application built to treat
each local device as a first-class, always-writable replica. Its purpose is to:

  - Let users create, edit, search, and delete notes and to-do items with zero
    latency and full functionality even with no internet connection or after a
    full browser reload.
  - Automatically synchronize and deterministically merge concurrent offline
    edits across paired devices when connectivity returns, without losing data.
  - Demonstrate real-world CRDT (Conflict-free Replicated Data Type) merging
    using a built-in "Power Cut" toggle that simulates an outage on demand.


2. SYSTEM ARCHITECTURE
--------------------------------------------------------------------------------
PowerCut Sync is organized as a TypeScript monorepo with two npm workspaces:

  - /client (React + Vite + PWA)
    - UI & Editor: CodeMirror 6 bound directly to Yjs via y-codemirror.next.
    - Local State: A single Y.Doc (Yjs CRDT document) per sync workspace.
    - Local Persistence: y-indexeddb stores every Yjs update in the browser's
      IndexedDB (`powercut-<syncCode>`).
    - Offline App Shell: vite-plugin-pwa generates a Web App Manifest and
      Workbox service worker so the UI loads even when completely offline.
    - Network Transport: @hocuspocus/provider syncs Yjs state vectors and
      incremental binary updates over WebSockets (`ws://localhost:1234`),
      gated by `navigator.onLine` and the "Power Cut" toggle.

  - /server (Node.js + Hocuspocus + SQLite)
    - WebSocket Sync Relay: @hocuspocus/server receives Yjs sync steps and
      broadcasts updates to all connected clients sharing the same workspace.
    - Persistence: @hocuspocus/extension-sqlite persists each document's Yjs
      binary state in `server/data/powercut.sqlite` so updates survive server
      restarts and devices that reconnect at different times still converge.
    - Authentication: `onAuthenticate` validates a 24–128 character URL-safe
      sync code (`[A-Za-z0-9_-]`) and verifies it matches the requested
      document name, rejecting empty, short, or mismatched codes.


3. THEORY OF HOW IT WORKS (CRDT MERGING)
--------------------------------------------------------------------------------
Instead of sending whole JSON snapshots back and forth, every change is encoded
as a commutative, idempotent CRDT operation inside a `Y.Doc`. Because Yjs
operations form a mathematical join-semilattice, any two devices that exchange
their missing updates—in any order, even after arbitrary offline periods—are
guaranteed to converge to the exact same state.

  A. Concurrent Note Editing (`Y.Map` + `Y.Text`)
     - Each note is stored in the `notes` `Y.Map` keyed by UUID, with a nested
       `Y.Text` for the note body.
     - CodeMirror 6 is bound to `Y.Text` through `y-codemirror.next`. Every
       keystroke inserts or deletes characters tagged with a unique `(clientID,
       logicalClock)` identifier.
     - If Device A and Device B both go offline and edit the same note, each
       records its own causal character operations locally. When both reconnect
       to Hocuspocus, Yjs exchanges only the missing state-vector deltas and
       interleaves both edits deterministically—neither device's text is lost.

  B. Delete vs. Concurrent Edit (Tombstone Policy)
     - Deleting a note does not remove its entry from the `notes` `Y.Map`.
       Instead, it sets a boolean field `deleted: true` (a tombstone).
     - If Device A deletes a note while Device B edits that same note offline,
       merging their documents sets `deleted: true` (hiding the note on both
       devices) while preserving Device B's `Y.Text` edits inside the CRDT
       history rather than throwing an error or resurrecting a deleted note.

  C. Concurrent To-Do Add, Complete, Edit, and Reorder (Fractional Indexing)
     - Storing to-dos in a `Y.Array` and reordering via delete+insert can
       duplicate or lose concurrent edits (for example, if Device A moves an
       item while Device B marks it complete).
     - PowerCut Sync instead stores to-dos in a `todos` `Y.Map` keyed by UUID,
       where each item has `text`, `completed`, and a floating-point `order`
       (fractional index).
     - Reordering an item updates only its `order` to the midpoint between its
       new neighbors (`(prev.order + next.order) / 2`), and the UI sorts by
       `order` ascending with `id` as a deterministic tie-breaker.
     - Because `order`, `completed`, and `text` are independent fields in a
       `Y.Map`, Device A reordering an item while Device B completes or edits it
       converges cleanly with no duplicates and no lost updates.

  D. Offline Reload & Automatic Reconnect
     - While offline (either via network loss or the "Power Cut" button),
       `y-indexeddb` flushes every local Yjs update to IndexedDB. Reloading the
       page reconstructs the `Y.Doc` from IndexedDB immediately.
     - When connectivity is restored, `HocuspocusProvider` reconnects, performs
       a Yjs sync-step handshake (sending only operations the server has not
       seen and receiving operations the client missed), and transitions the
       status indicator from `Offline` -> `Syncing` -> `Synced`.

  E. Device Pairing
     - Each device generates a random 32-character URL-safe sync code stored in
       `localStorage`. Sharing that code via the "Pair Device" modal points a
       second device to the same `Y.Doc` name and IndexedDB namespace, allowing
       ad-hoc multi-device sync without user accounts.


4. QUICK START
--------------------------------------------------------------------------------
From `C:\projects\powercut-sync`:

  npm.cmd ci --ignore-scripts
  npm.cmd run dev

Open http://localhost:5173/ in two separate browser profiles or incognito
windows, pair them with the same sync code, and use the "Power Cut" button to
simulate offline edits and observe automatic CRDT merging on reconnect.
================================================================================
