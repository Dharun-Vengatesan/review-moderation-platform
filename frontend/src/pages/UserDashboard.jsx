import { useEffect, useState } from 'react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function UserDashboard() {
  const [itemName, setItemName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function fetchMyReviews() {
    setLoadingReviews(true);
    try {
      const res = await api.get('/reviews/my');
      setReviews(res.data.reviews || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your reviews.');
    } finally {
      setLoadingReviews(false);
    }
  }

  useEffect(() => {
    fetchMyReviews();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post('/reviews', {
        itemName,
        rating: Number(rating),
        comment,
      });
      setSuccess(res.data.message || 'Review submitted and pending moderation.');
      setItemName('');
      setRating(5);
      setComment('');
      await fetchMyReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container">
      <div className="grid-2">
        <section className="card">
          <h2>Submit a Review</h2>
          <p className="subtitle">Only one review per item is permitted per user.</p>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="item-name">Item Name</label>
              <input
                id="item-name"
                type="text"
                required
                minLength={2}
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., Sony WH-1000XM5"
              />
            </div>

            <div className="form-group">
              <label htmlFor="rating">Rating (1–5)</label>
              <select
                id="rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                <option value={5}>5 - Excellent</option>
                <option value={4}>4 - Good</option>
                <option value={3}>3 - Average</option>
                <option value={2}>2 - Poor</option>
                <option value={1}>1 - Very Poor</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="comment">Review Comment</label>
              <textarea
                id="comment"
                rows={4}
                required
                minLength={5}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your honest experience with this item..."
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </section>

        <section className="card">
          <div className="review-header">
            <h2 style={{ marginBottom: 0 }}>My Submitted Reviews</h2>
            <button type="button" className="btn btn-secondary" onClick={fetchMyReviews}>
              Refresh
            </button>
          </div>
          <p className="subtitle" style={{ marginTop: '0.25rem' }}>
            Live moderation statuses fetched from MongoDB.
          </p>

          {loadingReviews ? (
            <p>Loading your reviews...</p>
          ) : reviews.length === 0 ? (
            <div className="empty-state">You have not submitted any reviews yet.</div>
          ) : (
            <div className="review-list">
              {reviews.map((review) => (
                <article key={review._id} className="review-item">
                  <div className="review-header">
                    <span className="review-title">{review.itemName}</span>
                    <StatusBadge status={review.status} />
                  </div>
                  <div className="review-meta">
                    Rating: <strong>{review.rating}/5</strong> · Submitted{' '}
                    {new Date(review.createdAt).toLocaleString()}
                  </div>
                  <p className="review-comment">{review.comment}</p>
                  {review.moderationNote && (
                    <div className="review-meta">
                      <strong>Moderator note:</strong> {review.moderationNote}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
