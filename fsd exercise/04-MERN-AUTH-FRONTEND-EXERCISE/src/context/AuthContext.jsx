import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { currentUser, loginUser, logoutUser, registerUser } from "../api/authApi";
import { setUnauthorizedHandler } from "../api/axiosClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [sessionMessage, setSessionMessage] = useState("");

  const expireSession = useCallback(function() {
    setUser(null);
    setStatus("guest");
    setSessionMessage("Session expired. Please log in again.");
    if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
      window.location.assign("/login");
    }
  }, []);

  useEffect(function() {
    setUnauthorizedHandler(function() {
      if (status !== "loading") expireSession();
    });
    return function() { setUnauthorizedHandler(null); };
  }, [expireSession, status]);

  const restore = useCallback(async function() {
    try {
      const result = await currentUser(true);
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
    const result = await loginUser(values);
    setUser(result.data);
    setStatus("authenticated");
    setSessionMessage("");
    return result;
  }, []);

  const signOut = useCallback(async function() {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setStatus("guest");
    }
  }, []);

  const signUp = useCallback(function(values) {
    return registerUser(values);
  }, []);

  const reloadProfile = useCallback(async function() {
    const result = await currentUser(false);
    setUser(result.data);
    setStatus("authenticated");
    return result;
  }, []);

  const value = useMemo(function() {
    return { user, status, sessionMessage, signIn, signOut, signUp, reloadProfile };
  }, [user, status, sessionMessage, signIn, signOut, signUp, reloadProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
