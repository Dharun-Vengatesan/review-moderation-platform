require('dotenv').config();

const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { seedModerator } = require('../src/config/seedModerator');

let initPromise = null;

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB(process.env.MONGODB_URI);
      await seedModerator();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

module.exports = async function handler(req, res) {
  await ensureInitialized();
  return app(req, res);
};
