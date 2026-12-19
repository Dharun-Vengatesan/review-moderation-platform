require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedModerator } = require('./config/seedModerator');

const PORT = Number(process.env.PORT) || 5000;

function validateEnvironment() {
  const secret = process.env.JWT_SECRET || '';
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }
}

async function startServer() {
  validateEnvironment();
  await connectDB(process.env.MONGODB_URI);
  await seedModerator();

  const server = app.listen(PORT, () => {
    console.log(`Review Moderation API listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
