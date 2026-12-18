import { Link, useNavigate } from "react-router";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Message } from "../components/Messages";
import { messageFromError } from "../utils/validators";

export default function DashboardPage() {
  const { user, signOut, reload } = useAuth();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function refresh() {
    setBusy(true);
    setMessage("");
    try {
      await reload();
      setMessage("Profile refreshed.");
    } catch (error) {
      setMessage(messageFromError(error));
    } finally {
      setBusy(false);
    }
  }
  async function exit() {
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      navigate("/login", {
        replace: true,
        state: { message: messageFromError(error) }
      });
    }
  }
  return (
    <main className="panel">
      <h1>{user.role === "ADMIN" ? "Admin Dashboard" : "Customer Dashboard"}</h1>
      <p>Welcome, {user.name}.</p>
      <dl className="profile">
        <dt>Name</dt><dd>{user.name}</dd>
        <dt>Email</dt><dd>{user.email}</dd>
        <dt>Age</dt><dd>{user.age}</dd>
        <dt>Role</dt><dd>{user.role}</dd>
      </dl>
      <Message>{message}</Message>
      <p><Link to="/requests">Open requests</Link></p>
      <button disabled={busy} onClick={refresh}>{busy ? "Please wait..." : "Reload profile"}</button>
      <button onClick={exit}>Log out</button>
    </main>
  );
}
