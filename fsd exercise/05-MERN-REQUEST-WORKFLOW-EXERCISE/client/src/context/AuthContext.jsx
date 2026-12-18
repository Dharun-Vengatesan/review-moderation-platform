import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { login, logout, me, register } from "../api/authApi";
import { setExpireSession } from "../api/axiosClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [sessionMessage, setSessionMessage] = useState("");
  const navigate = useNavigate();

  const endSession = useCallback(function(showMessage = true) {
    setUser(null);
    setStatus("guest");
    setSessionMessage(showMessage ? "Session expired. Please log in again." : "");
    if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  useEffect(function() {
    setExpireSession(function() { endSession(true); });
    return function() { setExpireSession(null); };
  }, [endSession]);

  const restore = useCallback(async function() {
    try {
      const result = await me(true);
      setUser(result.data);
      setStatus("authenticated");
    } catch (error) {
      setUser(null);
      setStatus("guest");
      setSessionMessage(error.response && error.response.status === 401
        ? ""
        : "Cannot reach the server. Please try again.");
    }
  }, []);
  useEffect(function() { restore(); }, [restore]);

  const signIn = useCallback(async function(values) {
    const result = await login(values);
    setUser(result.data);
    setStatus("authenticated");
    setSessionMessage("");
    return result;
  }, []);
  const signOut = useCallback(async function() {
    try {
      await logout();
    } finally {
      setUser(null);
      setStatus("guest");
    }
  }, []);
  const signUp = useCallback(function(values) { return register(values); }, []);
  const reload = useCallback(async function() {
    const result = await me(false);
    setUser(result.data);
    return result;
  }, []);

  const value = useMemo(function() {
    return { user, status, sessionMessage, signIn, signOut, signUp, reload };
  }, [user, status, sessionMessage, signIn, signOut, signUp, reload]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
