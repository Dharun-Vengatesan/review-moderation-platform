const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendPasswordResetEmail } = require('../utils/mailer');

function signAccessToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required.');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
      name: user.name,
      tv: user.tokenVersion || 0,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
}

/**
 * Register a new standard USER account.
 * Role is strictly assigned as 'USER' server-side regardless of request payload.
 */
async function register(req, res, next) {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ message: 'Password must be between 6 and 128 characters.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'USER',
    });

    const token = signAccessToken(user);
    return res.status(201).json({
      message: 'Registration successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Authenticate an existing USER or MODERATOR and issue a JWT token.
 */
async function login(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signAccessToken(user);
    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Return the authenticated user's profile fetched from MongoDB.
 */
async function getMe(req, res) {
  return res.status(200).json({ user: req.user.toSafeObject() });
}

/**
 * Generate a single-use SHA-256-hashed password reset token (15-minute expiry).
 * Never exposes reset tokens for MODERATOR accounts or when demo mode is off.
 */
async function forgotPassword(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ email });
    const responsePayload = {
      message: 'If an account with that email exists, password reset instructions have been generated.',
    };

    if (!user) {
      return res.status(200).json(responsePayload);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const emailSent = await sendPasswordResetEmail(user.email, rawToken);
    const canExposeDemoToken =
      !emailSent &&
      user.role === 'USER' &&
      (process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_RESET_TOKEN === 'true');

    if (canExposeDemoToken) {
      responsePayload.resetToken = rawToken;
    }

    return res.status(200).json(responsePayload);
  } catch (err) {
    return next(err);
  }
}

/**
 * Reset a user's password using a valid, unexpired single-use reset token.
 * Increments tokenVersion to revoke all previously issued JWT sessions.
 */
async function resetPassword(req, res, next) {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Reset token and new password are required.' });
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ message: 'New password must be between 6 and 128 characters.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    return res.status(200).json({
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
};
