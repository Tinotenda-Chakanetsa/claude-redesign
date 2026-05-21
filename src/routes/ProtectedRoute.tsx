import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { authService } from "@/services/auth";
import { useAuthStore } from "@/store/authStore";
import { PageLoader } from "@/components/ui/Spinner";

/**
 * Gate for authenticated routes. Redirects to /login when there is no
 * session, and refreshes the current user / permissions on entry so RBAC
 * is never stale.
 */
export function ProtectedRoute() {
  const access = useAuthStore((s) => s.access);
  const user = useAuthStore((s) => s.user);
  const setMe = useAuthStore((s) => s.setMe);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["me"],
    queryFn: authService.me,
    enabled: Boolean(access),
    staleTime: 60_000,
    retry: false,
  });

  useEffect(() => {
    if (data) setMe(data);
  }, [data, setMe]);

  if (!access) return <Navigate to="/login" replace />;
  if (isError) return <Navigate to="/login" replace />;
  if (isLoading && !user) return <PageLoader label="Loading your workspace…" />;

  return <Outlet />;
}
