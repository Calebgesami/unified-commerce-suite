import { useAdminAuth } from "@/hooks/useAdminAuth";
import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";

export function AdminGuard() {
  const { loading, hasAccess, user } = useAdminAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin" replace />;
  }

  if (!hasAccess) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}
