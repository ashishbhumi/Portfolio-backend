// Local MongoDB for development, no install needed.
// Runs a real mongod (via mongodb-memory-server's cached binary) on 127.0.0.1:27017
// and keeps data in ./.data/mongo, so it survives restarts.
//   npm run db:local     (Ctrl+C to stop)
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { MongoMemoryServer } from 'mongodb-memory-server';

const port = Number(process.env.DB_PORT ?? 27017);
const dbPath = resolve(process.cwd(), '.data/mongo');
mkdirSync(dbPath, { recursive: true });

const server = await MongoMemoryServer.create({
  instance: { port, ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger' },
});

console.log(`\n  MongoDB running at ${server.getUri()}portfolio`);
console.log(`  Data folder: ${dbPath}`);
console.log('  Press Ctrl+C to stop.\n');

const stop = async () => {
  await server.stop({ doCleanup: false, force: false });
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
