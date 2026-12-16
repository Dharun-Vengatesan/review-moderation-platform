const mongoose = require('mongoose');
const User = require('../models/User');
const Review = require('../models/Review');

/**
 * Connect to MongoDB and synchronize schema indexes (including the
 * compound unique index on Review(user, itemKey) for duplicate prevention).
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required.');
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  await mongoose.connect(uri);
  await Promise.all([User.syncIndexes(), Review.syncIndexes()]);
}

module.exports = { connectDB };
