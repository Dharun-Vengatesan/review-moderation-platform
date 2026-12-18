import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { messageFromError } from "../utils/validators";

export default function DashboardPage() {
  const { user, signOut, reloadProfile } = useAuth();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const roleHeading = user.role === "ADMIN" ? "Admin Dashboard" : "Customer Dashboard";

  async function refresh() {
    setBusy(true);
    setMessage("");
    try {
      await reloadProfile();
      setMessage("Profile refreshed.");
    } catch (error) {
      setMessage(messageFromError(error));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      navigate("/login", {
        replace: true,
        state: { message: "Logged out. " + messageFromError(error) }
      });
    }
  }

  return (
    <main className="card">
      <h1>{roleHeading}</h1>
      <p>Welcome, {user.name}.</p>
      <dl>
        <dt>Name</dt><dd>{user.name}</dd>
        <dt>Email</dt><dd>{user.email}</dd>
        <dt>Age</dt><dd>{user.age}</dd>
        <dt>Role</dt><dd>{user.role}</dd>
      </dl>
      {message && <p role="status">{message}</p>}
      <button disabled={busy} onClick={refresh}>{busy ? "Please wait..." : "Reload profile"}</button>
      <button onClick={logout}>Log out</button>
    </main>
  );
}
