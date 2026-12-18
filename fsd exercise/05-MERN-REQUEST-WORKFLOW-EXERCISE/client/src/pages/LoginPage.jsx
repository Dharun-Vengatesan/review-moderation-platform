import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { messageFromError, validateLogin } from "../utils/validators";
import { Message } from "../components/Messages";

export default function LoginPage() {
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function change(event) {
    setValues(function(old) { return { ...old, [event.target.name]: event.target.value }; });
  }
  async function submit(event) {
    event.preventDefault();
    const invalid = validateLogin(values);
    setErrors(invalid);
    setMessage("");
    if (invalid.length) return;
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
  return (
    <main className="panel narrow">
      <h1>Sign in</h1>
      {location.state && <Message>{location.state.message}</Message>}
      <Message error>{auth.sessionMessage}</Message>
      <Message error>{message}</Message>
      {errors.map(function(item) { return <Message error key={item}>{item}</Message>; })}
      <form onSubmit={submit}>
        <label>Email<input name="email" type="email" required value={values.email} onChange={change} /></label>
        <label>Password<input name="password" type="password" required value={values.password} onChange={change} /></label>
        <button disabled={busy}>{busy ? "Please wait..." : "Sign in"}</button>
      </form>
      <p>Need an account? <Link to="/register">Register</Link></p>
    </main>
  );
}
