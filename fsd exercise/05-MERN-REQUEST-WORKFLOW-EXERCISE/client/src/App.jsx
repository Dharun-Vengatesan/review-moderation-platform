import { Link, Navigate, Route, Routes, useNavigate } from "react-router";
import { useAuth } from "./context/AuthContext";
import { ProtectedRoute, PublicOnlyRoute, RoleRoute } from "./components/Guards";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import RequestsPage from "./pages/RequestsPage";
import RequestNewPage from "./pages/RequestNewPage";
import RequestDetailPage from "./pages/RequestDetailPage";
import { NotAllowedPage, NotFoundPage } from "./pages/InfoPages";

function Home() {
  const { status } = useAuth();
  if (status === "loading") return <p role="status">Checking session...</p>;
  return <Navigate to={status === "authenticated" ? "/dashboard" : "/login"} replace />;
}
function Shell({ children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  async function handleLogout() {
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      navigate("/login", { replace: true, state: { message: "Logged out. Please sign in again." } });
    }
  }
  return (
    <>
      <header className="site-header">
        <Link to="/dashboard">Loan Request Desk</Link>
        <nav>
          {user && <Link to="/requests">Requests</Link>}
          {user && <button onClick={handleLogout}>Log out</button>}
        </nav>
      </header>
      {children}
    </>
  );
}

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/requests/new" element={<RoleRoute role="USER"><RequestNewPage /></RoleRoute>} />
          <Route path="/requests/:id" element={<RequestDetailPage />} />
          <Route path="/not-allowed" element={<NotAllowedPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Shell>
  );
}
