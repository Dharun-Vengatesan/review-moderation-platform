import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { createDraft } from "../api/requestApi";
import { Message } from "../components/Messages";
import { messageFromError, validateRequest } from "../utils/validators";

const emptyValues = { loanType: "HOME", amount: "", tenureMonths: "", purpose: "" };

export default function RequestNewPage() {
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  function change(event) {
    setValues(function(old) { return { ...old, [event.target.name]: event.target.value }; });
  }
  async function submit(event) {
    event.preventDefault();
    const invalid = validateRequest(values);
    setErrors(invalid);
    setMessage("");
    if (invalid.length) return;
    setBusy(true);
    try {
      const result = await createDraft({
        ...values,
        amount: Number(values.amount),
        tenureMonths: Number(values.tenureMonths)
      });
      navigate("/requests/" + result.data._id, {
        replace: true,
        state: { message: "Draft saved. Submit it when you are ready." }
      });
    } catch (error) {
      setMessage(messageFromError(error));
      const backendErrors = error.response && error.response.data && error.response.data.errors;
      if (Array.isArray(backendErrors)) setErrors(backendErrors);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="panel narrow">
      <h1>New loan request</h1>
      <Message error>{message}</Message>
      {errors.map(function(error) { return <Message error key={error}>{error}</Message>; })}
      <form onSubmit={submit}>
        <label>Loan type
          <select name="loanType" value={values.loanType} onChange={change}>
            {["HOME", "PERSONAL", "EDUCATION", "VEHICLE"].map(function(type) {
              return <option key={type}>{type}</option>;
            })}
          </select>
        </label>
        <label>Amount<input name="amount" type="number" min="10000" max="10000000" step="1" value={values.amount} onChange={change} /></label>
        <label>Tenure in months<input name="tenureMonths" type="number" min="6" max="360" step="1" value={values.tenureMonths} onChange={change} /></label>
        <label>Purpose<textarea name="purpose" minLength="10" maxLength="200" value={values.purpose} onChange={change} /></label>
        <button disabled={busy}>{busy ? "Saving..." : "Save as draft"}</button>
      </form>
      <Link to="/requests">Back to requests</Link>
    </main>
  );
}
