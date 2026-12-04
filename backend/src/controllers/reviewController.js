const Review = require('../models/Review');
const { normalizeItemKey } = require('../models/Review');

/**
 * Submit a new review for an item (USER role only).
 * Enforces duplicate prevention via explicit DB check + compound unique index.
 */
async function createReview(req, res, next) {
  try {
    const itemName = typeof req.body.itemName === 'string' ? req.body.itemName.trim() : '';
    const comment = typeof req.body.comment === 'string' ? req.body.comment.trim() : '';
    const rating = Number(req.body.rating);

    if (!itemName || !comment || req.body.rating === undefined || req.body.rating === '') {
      return res.status(400).json({ message: 'Item name, rating, and comment are required.' });
    }

    const itemKey = normalizeItemKey(itemName);
    const existing = await Review.findOne({ user: req.user._id, itemKey });
    if (existing) {
      return res.status(409).json({
        message: `You have already submitted a review for "${existing.itemName}". Duplicate reviews for the same item are not allowed.`,
      });
    }

    const review = await Review.create({
      user: req.user._id,
      itemName,
      itemKey,
      rating,
      comment,
      status: 'PENDING',
    });

    return res.status(201).json({
      message: 'Review submitted successfully and is pending moderation.',
      review,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Fetch all reviews submitted by the currently authenticated USER from MongoDB.
 */
async function getMyReviews(req, res, next) {
  try {
    const reviews = await Review.find({ user: req.user._id })
      .populate('moderatedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ reviews });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createReview,
  getMyReviews,
};
