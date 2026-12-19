const mongoose = require('mongoose');
const Review = require('../models/Review');
const { REVIEW_STATUSES } = require('../models/Review');

const MODERATION_DECISIONS = ['APPROVED', 'REJECTED'];

/**
 * List all submitted reviews across users (MODERATOR role only).
 * Supports optional ?status=PENDING|APPROVED|REJECTED query filtering.
 */
async function getAllReviews(req, res, next) {
  try {
    const filter = {};
    if (req.query.status !== undefined) {
      if (typeof req.query.status !== 'string') {
        return res.status(400).json({ message: 'Invalid status filter parameter.' });
      }
      const requestedStatus = req.query.status.trim().toUpperCase();
      if (!REVIEW_STATUSES.includes(requestedStatus)) {
        return res.status(400).json({
          message: `Invalid status filter. Allowed values: ${REVIEW_STATUSES.join(', ')}.`,
        });
      }
      filter.status = requestedStatus;
    }

    const reviews = await Review.find(filter)
      .populate('user', 'name email role')
      .populate('moderatedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ reviews });
  } catch (err) {
    return next(err);
  }
}

/**
 * Approve or reject a review (MODERATOR role only) and persist decision in MongoDB.
 */
async function updateReviewStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid review ID.' });
    }

    const status = typeof req.body.status === 'string' ? req.body.status.trim().toUpperCase() : '';
    if (!MODERATION_DECISIONS.includes(status)) {
      return res.status(400).json({
        message: `Moderation status must be one of: ${MODERATION_DECISIONS.join(', ')}.`,
      });
    }

    const moderationNote =
      typeof req.body.moderationNote === 'string' ? req.body.moderationNote.trim() : '';

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    review.status = status;
    review.moderatedBy = req.user._id;
    review.moderatedAt = new Date();
    review.moderationNote = moderationNote;
    await review.save();

    await review.populate([
      { path: 'user', select: 'name email role' },
      { path: 'moderatedBy', select: 'name email' },
    ]);

    return res.status(200).json({
      message: `Review ${status.toLowerCase()} successfully.`,
      review,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllReviews,
  updateReviewStatus,
};
