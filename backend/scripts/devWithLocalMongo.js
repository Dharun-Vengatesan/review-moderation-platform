/**
 * Local development helper that boots a persistent WiredTiger MongoDB instance
 * when MONGODB_URI is not already configured in .env.
 */
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { seedModerator } = require('../src/config/seedModerator');

const PORT = Number(process.env.PORT) || 5000;

async function startLocalDevServer() {
  let mongod = null;

  if (!process.env.MONGODB_URI || process.env.USE_LOCAL_MONGO === 'true') {
    const dbName = process.env.LOCAL_MONGO_DB_NAME || 'review_moderation';
    const dbPath = path.resolve(__dirname, '..', process.env.LOCAL_MONGO_DB_PATH || '.mongodb-data');
    fs.mkdirSync(dbPath, { recursive: true });

    mongod = await MongoMemoryServer.create({
      instance: {
        dbName,
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });

    process.env.MONGODB_URI = mongod.getUri(dbName);
  }

  await connectDB(process.env.MONGODB_URI);
  await seedModerator();

  const server = app.listen(PORT, () => {
    console.log(`Review Moderation API listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    if (mongod) {
      await mongod.stop();
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startLocalDevServer().catch((err) => {
  console.error('Failed to start local dev server:', err);
  process.exit(1);
});
