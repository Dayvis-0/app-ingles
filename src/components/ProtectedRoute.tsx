import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { AuthRole } from "../lib/auth";
import { LoadingScreen } from "./ui";

type ProtectedRouteProps = {
  allowedRoles?: AuthRole[];
};

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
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
