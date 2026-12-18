import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import {
  cancelRequest, discardDraft, getRequest, decideRequest, submitDraft, updateDraft
} from "../api/requestApi";
import InlineConfirm from "../components/InlineConfirm";
import { Loading, Message } from "../components/Messages";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { messageFromError, validateRequest } from "../utils/validators";

function showDate(value) {
  return value ? new Date(value).toLocaleString() : "—";
}
const actionCalls = {
  submit: submitDraft,
  discard: discardDraft,
  cancel: cancelRequest
};
const prompts = {
  submit: "After submitting you cannot edit. Continue?",
  discard: "Discard this draft?",
  cancel: "Cancel this request?"
};

export default function RequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState("");
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [validation, setValidation] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();

  const load = useCallback(async function() {
    setLoading(true);
    setError("");
    try {
      const result = await getRequest(id);
      setRequest(result.data);
      setValues({
        loanType: result.data.loanType,
        amount: String(result.data.amount),
        tenureMonths: String(result.data.tenureMonths),
        purpose: result.data.purpose
      });
    } catch (problem) {
      setError(messageFromError(problem));
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(function() { load(); }, [load]);

  async function runAction(action, valuesArg) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let result;
      if (action === "decide") result = await decideRequest(id, valuesArg);
      else result = await actionCalls[action](id);
      setMessage(result.message);
      if (action === "discard") {
        navigate("/requests", { replace: true, state: { message: "Draft discarded." } });
        return;
      }
      setConfirm("");
      setEditing(false);
      await load();
    } catch (problem) {
      const failure = messageFromError(problem);
      const backendErrors = problem.response && problem.response.data && problem.response.data.errors;
      if (Array.isArray(backendErrors)) setValidation(backendErrors);
      if (problem.response && problem.response.status === 409) {
        await load();
        setError(failure);
      } else {
        setError(failure);
      }
    } finally {
      setBusy(false);
    }
  }
  async function saveEdit(event) {
    event.preventDefault();
    const invalid = validateRequest(values);
    setValidation(invalid);
    if (invalid.length) return;
    setBusy(true);
    setError("");
    try {
      const result = await updateDraft(id, {
        loanType: values.loanType,
        amount: Number(values.amount),
        tenureMonths: Number(values.tenureMonths),
        purpose: values.purpose
      });
      setMessage(result.message);
      setEditing(false);
      await load();
    } catch (problem) {
      const failure = messageFromError(problem);
      const backendErrors = problem.response && problem.response.data && problem.response.data.errors;
      if (Array.isArray(backendErrors)) setValidation(backendErrors);
      if (problem.response && problem.response.status === 409) {
        await load();
        setError(failure);
      } else {
        setError(failure);
      }
    } finally {
      setBusy(false);
    }
  }
  async function decide(status) {
    const text = remarks.trim();
    if (status === "REJECTED" && !text) {
      setError("Remarks are required when rejecting a request");
      return;
    }
    if (text.length > 300) {
      setError("Remarks must be 300 characters or fewer");
      return;
    }
    await runAction("decide", { status, remarks: text });
  }
  function change(event) {
    setValues(function(old) { return { ...old, [event.target.name]: event.target.value }; });
  }
  if (loading) return <main className="panel"><Loading /></main>;
  if (error === "Request not found" || error === "Invalid request id") {
    return <main className="panel"><Message error>{error}</Message><Link to="/requests">Back to requests</Link></main>;
  }
  if (!request) {
    return <main className="panel"><Message error>{error || "Could not load request"}</Message><Link to="/requests">Back to requests</Link></main>;
  }

  const owner = user.role === "USER" && request.user && String(request.user._id) === String(user._id);
  const admin = user.role === "ADMIN";
  return (
    <main className="panel">
      <div className="heading-row">
        <div><h1>{request.loanType} loan request</h1><StatusBadge status={request.status} /></div>
        <Link to="/requests">Back to requests</Link>
      </div>
      {location.state && <Message>{location.state.message}</Message>}
      <Message>{message}</Message>
      <Message error>{error}</Message>
      <dl className="request-details">
        {admin && request.user && <><dt>Requester</dt><dd>{request.user.name} · {request.user.email}</dd></>}
        <dt>Amount</dt><dd>{Number(request.amount).toLocaleString()}</dd>
        <dt>Tenure</dt><dd>{request.tenureMonths} months</dd>
        <dt>Purpose</dt><dd>{request.purpose}</dd>
        <dt>Created</dt><dd>{showDate(request.createdAt)}</dd>
        <dt>Submitted</dt><dd>{showDate(request.submittedAt)}</dd>
        <dt>Reviewed by</dt><dd>{request.reviewedBy ? request.reviewedBy.name : "—"}</dd>
        <dt>Reviewed at</dt><dd>{showDate(request.reviewedAt)}</dd>
        <dt>Remarks</dt><dd>{request.remarks || "—"}</dd>
      </dl>
      {editing && owner && request.status === "DRAFT" ? (
        <form onSubmit={saveEdit}>
          <label>Loan type<select name="loanType" value={values.loanType} onChange={change}>
            {["HOME", "PERSONAL", "EDUCATION", "VEHICLE"].map(function(item) { return <option key={item}>{item}</option>; })}
          </select></label>
          <label>Amount<input name="amount" type="number" value={values.amount} onChange={change} /></label>
          <label>Tenure<input name="tenureMonths" type="number" value={values.tenureMonths} onChange={change} /></label>
          <label>Purpose<textarea name="purpose" value={values.purpose} onChange={change} /></label>
          {validation.map(function(item) { return <Message error key={item}>{item}</Message>; })}
          <button disabled={busy}>Save changes</button>
          <button type="button" disabled={busy} onClick={() => setEditing(false)}>Stop editing</button>
        </form>
      ) : null}
      {!editing && owner && request.status === "DRAFT" && (
        <div className="actions">
          <button disabled={busy} onClick={() => setEditing(true)}>Edit</button>
          {confirm === "submit" ? <InlineConfirm prompt={prompts.submit} disabled={busy}
            onConfirm={() => runAction("submit")} onCancel={() => setConfirm("")} />
            : <button disabled={busy} onClick={() => setConfirm("submit")}>Submit</button>}
          {confirm === "discard" ? <InlineConfirm prompt={prompts.discard} disabled={busy}
            onConfirm={() => runAction("discard")} onCancel={() => setConfirm("")} />
            : <button disabled={busy} onClick={() => setConfirm("discard")}>Discard</button>}
        </div>
      )}
      {owner && request.status === "PENDING" && (
        confirm === "cancel" ? <InlineConfirm prompt={prompts.cancel} disabled={busy}
          onConfirm={() => runAction("cancel")} onCancel={() => setConfirm("")} />
          : <button disabled={busy} onClick={() => setConfirm("cancel")}>Cancel request</button>
      )}
      {admin && request.status === "PENDING" && (
        <section className="decision-panel">
          <label>Remarks<textarea maxLength="300" value={remarks} onChange={event => setRemarks(event.target.value)} /></label>
          <button disabled={busy} onClick={() => setConfirm("approve")}>Approve</button>
          <button disabled={busy} onClick={() => setConfirm("reject")}>Reject</button>
          {confirm === "approve" && <InlineConfirm prompt="Approve this request?" disabled={busy}
            onConfirm={() => decide("APPROVED")} onCancel={() => setConfirm("")} />}
          {confirm === "reject" && <InlineConfirm prompt="Reject this request?" disabled={busy}
            onConfirm={() => decide("REJECTED")} onCancel={() => setConfirm("")} />}
        </section>
      )}
    </main>
  );
}
