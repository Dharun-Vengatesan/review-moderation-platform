import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { messageFromError, validateLogin } from "../utils/validators";

export default function LoginPage() {
  const [values, setValues] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    const validation = validateLogin(values);
    setErrors(validation);
    setMessage("");
    if (validation.length) return;
    setBusy(true);
    try {
      await auth.signIn(values);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setMessage(messageFromError(error));
    } finally {
      setBusy(false);
    }
  }
  function change(event) {
    setValues(function(old) { return { ...old, [event.target.name]: event.target.value }; });
  }

  return (
    <main className="card">
      <h1>Sign in</h1>
      {location.state && location.state.message && <p role="status">{location.state.message}</p>}
      {auth.sessionMessage && <p role="alert">{auth.sessionMessage}</p>}
      {message && <p role="alert">{message}</p>}
      {errors.map(function(error) { return <p role="alert" key={error}>{error}</p>; })}
      <form onSubmit={submit}>
        <label>Email<input name="email" type="email" required value={values.email} onChange={change} /></label>
        <label>Password<input name="password" type="password" required value={values.password} onChange={change} /></label>
        <button disabled={busy}>{busy ? "Please wait..." : "Sign in"}</button>
      </form>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </main>
  );
}
