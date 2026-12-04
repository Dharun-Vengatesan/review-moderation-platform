import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

export default function ModeratorDashboard() {
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [notesById, setNotesById] = useState({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  async function fetchAllReviews() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/moderator/reviews');
      setReviews(res.data.reviews || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load submitted reviews.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAllReviews();
  }, []);

  const counts = useMemo(() => {
    const base = { ALL: reviews.length, PENDING: 0, APPROVED: 0, REJECTED: 0 };
    for (const r of reviews) {
      if (base[r.status] !== undefined) {
        base[r.status] += 1;
      }
    }
    return base;
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    if (filter === 'ALL') return reviews;
    return reviews.filter((r) => r.status === filter);
  }, [reviews, filter]);

  async function handleModeration(reviewId, status) {
    setError('');
    setFeedback('');
    setUpdatingId(reviewId);
    try {
      const moderationNote = notesById[reviewId] || '';
      const res = await api.patch(`/moderator/reviews/${reviewId}`, {
        status,
        moderationNote,
      });
      setFeedback(res.data.message || `Review ${status.toLowerCase()}.`);
      await fetchAllReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update review status.');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <main className="container">
      <section className="card">
        <div className="review-header">
          <div>
            <h1 style={{ marginBottom: '0.2rem' }}>Moderator Review Queue</h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              Inspect all user-submitted reviews and approve or reject publication.
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={fetchAllReviews}>
            Refresh
          </button>
        </div>

        <div className="filter-tabs" style={{ marginTop: '1rem' }}>
          {FILTERS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`tab-btn ${filter === tab ? 'active' : ''}`}
              onClick={() => setFilter(tab)}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {feedback && <div className="alert alert-success">{feedback}</div>}

        {loading ? (
          <p>Loading reviews...</p>
        ) : visibleReviews.length === 0 ? (
          <div className="empty-state">No reviews match the selected filter.</div>
        ) : (
          <div className="review-list">
            {visibleReviews.map((review) => {
              const isBusy = updatingId === review._id;
              return (
                <article key={review._id} className="review-item">
                  <div className="review-header">
                    <span className="review-title">{review.itemName}</span>
                    <StatusBadge status={review.status} />
                  </div>

                  <div className="review-meta">
                    By <strong>{review.user?.name || 'Unknown'}</strong> ({review.user?.email}) ·
                    Rating: <strong>{review.rating}/5</strong> ·{' '}
                    {new Date(review.createdAt).toLocaleString()}
                  </div>

                  <p className="review-comment">{review.comment}</p>

                  {review.moderationNote && (
                    <div className="review-meta">
                      <strong>Saved note:</strong> {review.moderationNote}
                    </div>
                  )}

                  <div className="mod-actions">
                    <input
                      type="text"
                      style={{ flex: '1 1 220px' }}
                      placeholder="Optional moderation note..."
                      value={notesById[review._id] ?? review.moderationNote ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [review._id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-success"
                      disabled={isBusy || review.status === 'APPROVED'}
                      onClick={() => handleModeration(review._id, 'APPROVED')}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={isBusy || review.status === 'REJECTED'}
                      onClick={() => handleModeration(review._id, 'REJECTED')}
                    >
                      Reject
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
