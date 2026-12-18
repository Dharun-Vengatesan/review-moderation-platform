import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { messageFromError, validateRegistration } from "../utils/validators";
import { Message } from "../components/Messages";

export default function RegisterPage() {
  const [values, setValues] = useState({ name: "", email: "", password: "", age: "" });
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const auth = useAuth();
  const navigate = useNavigate();

  function change(event) {
    setValues(function(old) { return { ...old, [event.target.name]: event.target.value }; });
  }
  async function submit(event) {
    event.preventDefault();
    const invalid = validateRegistration(values);
    setErrors(invalid);
    setMessage("");
    if (invalid.length) return;
    setBusy(true);
    try {
      await auth.signUp({ ...values, age: Number(values.age) });
      navigate("/login", { replace: true, state: { message: "Registration successful. Please log in." } });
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
      <h1>Create account</h1>
      <Message error>{message}</Message>
      {errors.map(function(item) { return <Message error key={item}>{item}</Message>; })}
      <form onSubmit={submit}>
        <label>Name<input name="name" required value={values.name} onChange={change} /></label>
        <label>Email<input name="email" type="email" required value={values.email} onChange={change} /></label>
        <label>Password<input name="password" type="password" required value={values.password} onChange={change} /></label>
        <label>Age<input name="age" type="number" min="18" step="1" required value={values.age} onChange={change} /></label>
        <button disabled={busy}>{busy ? "Please wait..." : "Register"}</button>
      </form>
      <p>Already registered? <Link to="/login">Sign in</Link></p>
    </main>
  );
}
