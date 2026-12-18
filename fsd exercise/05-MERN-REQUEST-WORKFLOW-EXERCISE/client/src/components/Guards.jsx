import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute() {
  const { status } = useAuth();
  if (status === "loading") return <p role="status">Checking session...</p>;
  return status === "authenticated" ? <Outlet /> : <Navigate to="/login" replace />;
}
export function PublicOnlyRoute() {
  const { status } = useAuth();
  if (status === "loading") return <p role="status">Checking session...</p>;
  return status === "authenticated" ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
export function RoleRoute({ role, children }) {
  const { user } = useAuth();
  return user.role === role ? children : <Navigate to="/not-allowed" replace />;
}
