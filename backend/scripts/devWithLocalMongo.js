/**
 * Local development helper that boots a persistent WiredTiger MongoDB instance
 * on disk (./.mongodb-data) when no external MongoDB server is installed.
 */
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { seedModerator } = require('../src/config/seedModerator');

const PORT = Number(process.env.PORT) || 5000;
const DB_PATH = path.resolve(__dirname, '..', '.mongodb-data');

async function startLocalDevServer() {
  fs.mkdirSync(DB_PATH, { recursive: true });

  const mongod = await MongoMemoryServer.create({
    instance: {
      dbName: 'review_moderation',
      dbPath: DB_PATH,
      storageEngine: 'wiredTiger',
    },
  });

  const uri = mongod.getUri('review_moderation');
  await connectDB(uri);
  await seedModerator();

  const server = app.listen(PORT, () => {
    console.log(`Local MongoDB (WiredTiger at ${DB_PATH}) running: ${uri}`);
    console.log(`Review Moderation API listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startLocalDevServer().catch((err) => {
  console.error('Failed to start local dev server:', err);
  process.exit(1);
});
