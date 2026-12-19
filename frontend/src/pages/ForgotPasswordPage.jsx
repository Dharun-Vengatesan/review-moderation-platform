import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [resetToken, setResetToken] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setResetToken('');
    setSubmitting(true);

    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.resetToken) {
        setResetToken(res.data.resetToken);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h1>Forgot Password</h1>
        <p className="subtitle">Enter your registered email to request a password reset token.</p>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="forgot-email">Email</label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Generating reset...' : 'Request Password Reset'}
          </button>
        </form>

        {resetToken && (
          <div className="demo-box">
            <strong>Reset Token (15-min expiry):</strong>
            <div style={{ wordBreak: 'break-all', margin: '0.4rem 0' }}>
              <code>{resetToken}</code>
            </div>
            <Link
              to={`/reset-password?token=${encodeURIComponent(resetToken)}`}
              className="btn btn-primary btn-block"
              style={{ marginTop: '0.5rem', textDecoration: 'none' }}
            >
              Proceed to Reset Password
            </Link>
          </div>
        )}

        <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
          Already have a token? <Link to="/reset-password">Reset password</Link> ·{' '}
          <Link to="/login">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
