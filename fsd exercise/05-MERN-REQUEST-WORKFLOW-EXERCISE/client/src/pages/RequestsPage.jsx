import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router";
import { listAll, listMine } from "../api/requestApi";
import { Loading, Message } from "../components/Messages";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { messageFromError } from "../utils/validators";

const userStatuses = ["DRAFT", "PENDING", "APPROVED", "REJECTED", "CANCELLED"];
const adminStatuses = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"];
function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export default function RequestsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();
  const statuses = user.role === "ADMIN" ? adminStatuses : userStatuses;

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = user.role === "ADMIN" ? await listAll() : await listMine();
      setItems(response.data || []);
    } catch (problem) {
      setError(messageFromError(problem));
    } finally {
      setLoading(false);
    }
  }
  useEffect(function() { load(); }, [user.role]);

  const visible = useMemo(function() {
    return statusFilter === "ALL"
      ? items
      : items.filter(function(item) { return item.status === statusFilter; });
  }, [items, statusFilter]);

  return (
    <main className="panel wide">
      <div className="heading-row">
        <div><h1>Requests</h1><p>Review and track loan requests.</p></div>
        <div className="actions">
          {user.role === "USER" && <Link className="button-link" to="/requests/new">New request</Link>}
          <button onClick={load} disabled={loading}>Refresh</button>
        </div>
      </div>
      <Message>{location.state && location.state.message}</Message>
      <Message error>{error}</Message>
      <div className="filters" aria-label="Filter by status">
        <button className={statusFilter === "ALL" ? "selected" : ""} onClick={() => setStatusFilter("ALL")}>All</button>
        {statuses.map(function(status) {
          return <button key={status} className={statusFilter === status ? "selected" : ""}
            onClick={() => setStatusFilter(status)}>{status}</button>;
        })}
      </div>
      {loading ? <Loading /> : visible.length === 0 ? <p>No requests yet.</p> : (
        <div className="table-scroll">
          <table>
            <thead><tr>
              <th>Loan type</th><th>Amount</th><th>Tenure</th><th>Status</th><th>Created</th>
              {user.role === "ADMIN" && <th>Requester</th>}
            </tr></thead>
            <tbody>{visible.map(function(item) {
              const requester = item.user && typeof item.user === "object" ? item.user : null;
              return (
                <tr key={item._id}>
                  <td><Link to={"/requests/" + item._id}>{item.loanType}</Link></td>
                  <td>{Number(item.amount).toLocaleString()}</td>
                  <td>{item.tenureMonths} months</td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>{formatDate(item.createdAt)}</td>
                  {user.role === "ADMIN" && <td>{requester ? requester.name + " (" + requester.email + ")" : "—"}</td>}
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </main>
  );
}
