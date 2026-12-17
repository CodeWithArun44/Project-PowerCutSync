import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Server } from '@hocuspocus/server';
import { SQLite } from '@hocuspocus/extension-sqlite';
import { verifySyncAuth } from './auth.js';

export interface SyncServerOptions {
  port?: number;
  database?: string;
}

const DEFAULT_PORT = Number(process.env.PORT ?? 1234);
const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = resolve(__dirname, '../data/powercut.sqlite');

export function createSyncServer(options: SyncServerOptions = {}): Server {
  const port = options.port ?? DEFAULT_PORT;
  const database = options.database ?? process.env.POWERCUT_DB ?? DEFAULT_DB_PATH;

  if (database !== ':memory:') {
    mkdirSync(dirname(database), { recursive: true });
  }

  return new Server({
    port,
    extensions: [new SQLite({ database })],
    async onAuthenticate({ token, documentName }) {
      return verifySyncAuth(token, documentName);
    },
  });
}

const isMain =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const server = createSyncServer();
  void server.listen().then(() => {
    console.log(`PowerCut Sync server listening on ws://localhost:${DEFAULT_PORT}`);
  });
}
