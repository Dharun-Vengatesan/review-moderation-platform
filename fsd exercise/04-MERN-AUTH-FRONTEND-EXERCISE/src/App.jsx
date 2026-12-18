import { Navigate, Route, Routes, Link } from "react-router";
import { ProtectedRoute, PublicOnlyRoute } from "./components/RouteGuards";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { useAuth } from "./context/AuthContext";

function HomeRedirect() {
  const { status } = useAuth();
  if (status === "loading") return <p role="status">Checking session...</p>;
  return <Navigate to={status === "authenticated" ? "/dashboard" : "/login"} replace />;
}
function NotFound() {
  return <main className="card"><h1>Page not found</h1><Link to="/">Return home</Link></main>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
