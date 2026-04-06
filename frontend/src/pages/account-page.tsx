import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";

import { getCurrentUser } from "@/api/auth";
import { Aside } from "@/components/aside";
import { AppShell } from "@/components/app-shell";
import { AccountFeature } from "@/features/account";
import { useAsideItems } from "@/hooks/use-aside-items";
import { usePanelCopy } from "@/hooks/use-panel-copy";
import { useSessionStore } from "@/store/session-store";

export function AccountPage() {
  const copy = usePanelCopy();
  const asideItems = useAsideItems();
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
      aside={<Aside items={asideItems} />}
      title={copy.title}
    >
      <AccountFeature />
    </AppShell>
  );
}
