import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { AuthRole } from "../lib/auth";

type ProtectedRouteProps = {
  allowedRoles?: AuthRole[];
};

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 font-bold">
        Cargando...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    if (role === "docente") {
      return <Navigate to="/docente" replace />;
    }
    if (role === "estudiante") {
      return <Navigate to="/estudiante" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
