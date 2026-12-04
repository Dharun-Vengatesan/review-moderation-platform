const bcrypt = require('bcryptjs');
const User = require('../models/User');

/**
 * Idempotently ensure a MODERATOR account exists using environment variables.
 * Public registration always creates USER accounts to prevent privilege escalation.
 */
async function seedModerator() {
  const email = (process.env.MODERATOR_EMAIL || '').trim().toLowerCase();
  const password = process.env.MODERATOR_PASSWORD || '';
  const name = (process.env.MODERATOR_NAME || 'Platform Moderator').trim();

  if (!email || !password) {
    return null;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'MODERATOR') {
      existing.role = 'MODERATOR';
      await existing.save();
    }
    return existing;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const moderator = await User.create({
    name,
    email,
    passwordHash,
    role: 'MODERATOR',
  });

  return moderator;
}

module.exports = { seedModerator };
