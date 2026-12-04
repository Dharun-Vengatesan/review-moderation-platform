import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const homePath = user?.role === 'MODERATOR' ? '/moderator' : user ? '/user' : '/login';

  return (
    <header className="navbar">
      <Link to={homePath} className="navbar-brand">
        Review Moderation Platform
      </Link>

      <div className="navbar-meta">
        {user ? (
          <>
            <span>{user.name}</span>
            <span className="role-pill">{user.role}</span>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              Log Out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </header>
  );
}
