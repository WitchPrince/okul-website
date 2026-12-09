import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, error, retry } = useAuth();
  if (loading) return <p role="status">Yükleniyor…</p>;
  if (error) return <div role="alert"><p>{error}</p><button onClick={retry}>Tekrar dene</button></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
