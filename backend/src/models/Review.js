const mongoose = require('mongoose');

const REVIEW_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];

/**
 * Normalize an item name into a canonical key so whitespace and casing
 * variations (e.g. "iPhone 15" vs "  iphone   15 ") are caught as duplicates.
 */
function normalizeItemKey(itemName) {
  if (typeof itemName !== 'string') {
    return '';
  }
  return itemName.trim().toLowerCase().replace(/\s+/g, ' ');
}

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required.'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters.'],
      maxlength: [150, 'Item name must not exceed 150 characters.'],
    },
    itemKey: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required.'],
      min: [1, 'Rating must be between 1 and 5.'],
      max: [5, 'Rating must be between 1 and 5.'],
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be a whole number between 1 and 5.',
      },
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required.'],
      trim: true,
      minlength: [5, 'Review comment must be at least 5 characters.'],
      maxlength: [1000, 'Review comment must not exceed 1000 characters.'],
    },
    status: {
      type: String,
      enum: REVIEW_STATUSES,
      default: 'PENDING',
      required: true,
      index: true,
    },
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    moderatedAt: {
      type: Date,
      default: null,
    },
    moderationNote: {
      type: String,
      trim: true,
      maxlength: [300, 'Moderation note must not exceed 300 characters.'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Critical business rule: a user must not be allowed to submit duplicate reviews for the same item.
reviewSchema.index({ user: 1, itemKey: 1 }, { unique: true });

reviewSchema.pre('validate', function syncItemKey() {
  if (this.itemName) {
    this.itemKey = normalizeItemKey(this.itemName);
  }
});

module.exports = mongoose.model('Review', reviewSchema);
module.exports.REVIEW_STATUSES = REVIEW_STATUSES;
module.exports.normalizeItemKey = normalizeItemKey;
