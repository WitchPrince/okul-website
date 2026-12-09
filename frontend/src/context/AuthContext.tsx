import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import axios from "axios";
import * as service from "../api/auth-service";
import { getErrorMessage, TOKEN_KEY } from "../api/client";
import type { LoginInput, User } from "../types/user";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string;
  login: (data: LoginInput) => Promise<void>;
  logout: () => void;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);

  const logout = useCallback(() => {
    generation.current += 1;
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setError("");
    setLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const current = generation.current;
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return () => controller.abort();
    }
    setLoading(true);
    setError("");
    service.getCurrentUser(controller.signal).then((result) => {
      if (!controller.signal.aborted && current === generation.current) setUser(result);
    }).catch((err: unknown) => {
      if (controller.signal.aborted || current !== generation.current) return;
      if (axios.isAxiosError(err) && err.response?.status === 401) logout();
      else setError(getErrorMessage(err));
    }).finally(() => {
      if (!controller.signal.aborted && current === generation.current) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt, logout]);

  const login = useCallback(async (data: LoginInput) => {
    const result = await service.login(data);
    generation.current += 1;
    localStorage.setItem(TOKEN_KEY, result.token);
    setUser(result.user);
    setError("");
    setLoading(false);
  }, []);

  return <AuthContext.Provider value={{
    user, loading, error, login, logout, retry: () => setAttempt((value) => value + 1),
  }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth, AuthProvider içinde kullanılmalıdır.");
  return context;
}
