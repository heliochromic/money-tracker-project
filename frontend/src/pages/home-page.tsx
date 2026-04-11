import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";

import { getCurrentUser } from "@/api/auth";
import { AppShell } from "@/components/app-shell";
import { HomeSidebar } from "@/features/home/components/home-sidebar";
import { HomeFeature } from "@/features/home";
import { usePanelCopy } from "@/hooks/use-panel-copy";
import { useSessionStore } from "@/store/session-store";

export function HomePage() {
  const copy = usePanelCopy();
  const setUser = useSessionStore((state) => state.setUser);
  const clearUser = useSessionStore((state) => state.clearUser);
  const currentUserQuery = useQuery({
    queryKey: ["current-user"],
    queryFn: getCurrentUser,
    retry: false
  });

  useEffect(() => {
    if (currentUserQuery.data?.user) {
      const user = currentUserQuery.data.user;
      setUser({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
        emailVerifiedAt: user.email_verified_at
      });
      return;
    }

    if (currentUserQuery.isError) {
      clearUser();
    }
  }, [clearUser, currentUserQuery.data, currentUserQuery.isError, setUser]);

  if (currentUserQuery.isError) {
    return <Navigate replace to="/login" />;
  }

  return (
    <AppShell
      aside={<HomeSidebar />}
      title={copy.title}
      variant="dashboard"
    >
      <HomeFeature />
    </AppShell>
  );
}
