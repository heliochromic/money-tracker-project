import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";

import { getCurrentUser } from "@/api/auth";
import { AppShell } from "@/components/app-shell";
import loginImage from "@/assets/image.png";
import { LoginFeature } from "@/features/auth";
import { usePanelCopy } from "@/hooks/use-panel-copy";
import { useSessionStore } from "@/store/session-store";

export function LoginPage() {
  const copy = usePanelCopy();
  const setUser = useSessionStore((state) => state.setUser);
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
    }
  }, [currentUserQuery.data, setUser]);

  if (currentUserQuery.isSuccess) {
    return <Navigate replace to="/" />;
  }

  return (
    <AppShell
      aside={
        <div className="login-aside">
          <LoginFeature />
        </div>
      }
      title={copy.title}
    >
      <div className="login-visual-wrap">
        <section className="login-visual">
          <img alt="Workspace preview" className="login-image" src={loginImage} />
        </section>
      </div>
    </AppShell>
  );
}
