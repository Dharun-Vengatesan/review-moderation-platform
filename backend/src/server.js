require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/db');
const { seedModerator } = require('./config/seedModerator');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDB(process.env.MONGODB_URI);
  await seedModerator();

  app.listen(PORT, () => {
    console.log(`Review Moderation API listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
