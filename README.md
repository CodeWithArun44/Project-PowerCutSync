# PowerCut Sync

An offline-first notes and to-do application that works without an internet connection, persists locally across reloads, and automatically merges concurrent edits across paired devices using CRDTs.

## The Problem

Most cloud note and task apps either block editing when offline or overwrite concurrent changes with "last write wins" when two devices reconnect after an outage. **PowerCut Sync** treats the local device as the primary source of truth so you can keep writing and checking off tasks during a power or network cut—and cleanly merge everything when connectivity returns.

## Architecture

```mermaid
flowchart LR
  subgraph DeviceA["Device A (React + Vite PWA)"]
    CMA["CodeMirror 6 + y-codemirror.next"] --> DocA["Y.Doc (CRDT)"]
    TodosA["To-Dos UI"] --> DocA
    DocA <--> IDBA["IndexedDB (y-indexeddb)"]
    DocA <--> ProvA["HocuspocusProvider + PowerCut Toggle"]
  end

  subgraph Server["Sync Server (Node)"]
    HP["@hocuspocus/server (WebSocket + Sync Code Auth)"]
    SQL[("@hocuspocus/extension-sqlite")]
    HP <--> SQL
  end

  subgraph DeviceB["Device B (React + Vite PWA)"]
    ProvB["HocuspocusProvider + PowerCut Toggle"] <--> DocB["Y.Doc (CRDT)"]
    DocB <--> IDBB["IndexedDB (y-indexeddb)"]
    DocB --> TodosB["To-Dos UI"]
    DocB --> CMB["CodeMirror 6 + y-codemirror.next"]
  end

  ProvA <-->|"WSS / WS (24+ char sync code)"| HP
  ProvB <-->|"WSS / WS (24+ char sync code)"| HP
```

## How CRDT Merging Works

PowerCut Sync stores all state inside a single `Y.Doc` per sync workspace:

1. **Notes (`Y.Map<Y.Map>`)**
   - Each note has a `Y.Text` body bound to CodeMirror 6 via `y-codemirror.next`.
   - When two devices edit the same note offline, `Y.Text` records character-level causal operations. On reconnect, Yjs deterministically interleaves both edits so neither device's text is lost.
2. **Delete vs. Edit (Tombstone Policy)**
   - Deleting a note sets `deleted: true` on the note's `Y.Map` rather than removing the entry from the `notes` map.
   - If Device A deletes a note while Device B edits it offline, the `deleted: true` tombstone wins when they sync (the note is hidden on both devices), while Device B's `Y.Text` edits remain intact inside the CRDT history.
3. **To-Dos (`Y.Map<Y.Map>` with Fractional Indexing)**
   - Each to-do is keyed by UUID with `text`, `completed`, and `order` (a floating-point fractional index).
   - Reordering updates `order` to the midpoint between its new neighbors rather than deleting and re-inserting in a `Y.Array`.
   - As a result, Device A reordering an item while Device B checks it off or edits its text merges cleanly without duplicating or dropping the item. Ties are broken deterministically by `id`.

## Setup & Commands

Prerequisites: **Node.js LTS** (v20+) and **npm**.

```bash
# 1. Install dependencies
npm install

# 2. Start both client (http://localhost:5173) and server (ws://localhost:1234)
npm run dev
```

Other useful commands:

```bash
# Type-check both workspaces
npm run typecheck

# Production build (server + client PWA)
npm run build

# Unit & server integration tests (Vitest)
npm test

# End-to-end multi-client & offline reload tests (Playwright)
npx playwright install chromium   # first time only
npm run test:e2e
```

## Demo Script (2-Minute Walkthrough)

1. Open `http://localhost:5173` in **two separate browser profiles or incognito windows** (Device A and Device B).
2. On Device A, click **Pair Device**, copy the 32-character sync code.
3. On Device B, click **Pair Device**, paste the sync code, and click **Connect**. Both headers should show **Synced** (green).
4. On Device A, click **+ New Note**, give it a title, and add a couple of to-dos. Watch them appear immediately on Device B.
5. Click **Power Cut** on **both** devices—their badges switch to **Offline** (red).
6. Edit the same note differently on Device A and Device B. On Device A, reorder a to-do; on Device B, check off a to-do and add a new one.
7. Reload Device A's tab while still offline—all local edits remain intact from IndexedDB.
8. Click **Restore Sync** on both devices. Both badges transition through **Syncing** to **Synced**, and both devices converge to the exact same note text and to-do list.

## Limitations

- **Sync code = capability secret**: Anyone with the 24–128 character sync code can read/write that workspace; there are no user accounts or per-user ACLs.
- **No end-to-end encryption**: The Hocuspocus server stores Yjs binary updates in SQLite in plaintext (TLS/WSS should be terminated in front of it in production).
- **Fractional index precision**: Repeatedly reordering items between the exact same two neighbors thousands of times can eventually exhaust IEEE-754 float precision without a periodic rebalance.
- **No trash/restore UI**: Tombstoned notes are hidden permanently in the UI (though still present in the Yjs doc).

## Next Steps

- Add a "Recently Deleted" view to restore tombstoned notes.
- Encrypt Yjs updates client-side with a key derived from the sync code before sending to Hocuspocus.
- Add periodic fractional-index rebalancing when neighbor gaps become smaller than `1e-9`.
