import { useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { deleteAccount, getCurrentUser, logout } from "@/api/auth";
import { AccountSummary } from "@/features/account/components/account-summary";
import { useSessionStore } from "@/store/session-store";

export function AccountFeature() {
  const navigate = useNavigate();
  const user = useSessionStore((state) => state.user);
  const setUser = useSessionStore((state) => state.setUser);
  const clearUser = useSessionStore((state) => state.clearUser);

  const userQuery = useQuery({
    queryKey: ["current-user"],
    queryFn: getCurrentUser,
    retry: false
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      clearUser();
      navigate("/login");
    }
  });

  const deleteAccountMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      clearUser();
      navigate("/login");
    }
  });

  const currentUser = userQuery.data?.user;

  useEffect(() => {
    if (currentUser) {
      setUser({
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        createdAt: currentUser.created_at,
        updatedAt: currentUser.updated_at,
        emailVerifiedAt: currentUser.email_verified_at
      });
    }
  }, [currentUser, setUser]);

  const resolvedUser = currentUser
    ? {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        createdAt: currentUser.created_at,
        updatedAt: currentUser.updated_at,
        emailVerifiedAt: currentUser.email_verified_at
      }
    : user;

  if (!resolvedUser) {
    return (
      <section className="stack">
        <article className="surface-card">
          <p className="section-label">Account</p>
          <h2 className="surface-title">No active session</h2>
          <p className="surface-copy">Sign in or create an account to view this page.</p>
        </article>
      </section>
    );
  }

  return (
    <AccountSummary
      createdAt={resolvedUser.createdAt}
      email={resolvedUser.email}
      emailVerifiedAt={resolvedUser.emailVerifiedAt}
      initials={resolvedUser.name.slice(0, 2).toUpperCase()}
      isDeletePending={deleteAccountMutation.isPending}
      isPending={logoutMutation.isPending}
      name={resolvedUser.name}
      onDeleteAccount={() => deleteAccountMutation.mutate()}
      onLogout={() => logoutMutation.mutate()}
    />
  );
}
