type AccountSummaryProps = {
  name: string;
  email: string;
  initials: string;
  createdAt: string;
  emailVerifiedAt: string | null;
  isPending: boolean;
  isDeletePending: boolean;
  onDeleteAccount: () => void;
  onLogout: () => void;
};

export function AccountSummary({
  name,
  email,
  initials,
  createdAt,
  emailVerifiedAt,
  isPending,
  isDeletePending,
  onDeleteAccount,
  onLogout
}: AccountSummaryProps) {
  const createdLabel = new Date(createdAt).toLocaleString();

  return (
    <section className="stack">
      <article className="surface-card account-card">
        <div className="avatar">{initials}</div>
        <div>
          <p className="section-label">Profile</p>
          <h2 className="surface-title">{name}</h2>
          <p className="surface-copy">{email}</p>
        </div>
      </article>
      <article className="surface-card session-card">
        <p className="section-label">Account</p>
        <h3 className="surface-title">Session details</h3>
        <div className="session-grid">
          <div className="session-item">
            <span className="session-key">Created</span>
            <strong className="session-value">{createdLabel}</strong>
          </div>
          <div className="session-item">
            <span className="session-key">Verification</span>
            <strong className={`session-badge ${emailVerifiedAt ? "is-verified" : "is-pending"}`}>
              {emailVerifiedAt ? "Verified" : "Pending"}
            </strong>
          </div>
          <div className="session-item session-item-wide">
            <span className="session-key">Workspace access</span>
            <strong className="session-value">Active session on this device</strong>
          </div>
        </div>
        <div className="account-actions">
          <button className="primary-button" disabled={isPending || isDeletePending} onClick={onLogout} type="button">
            {isPending ? "Signing out..." : "Sign out"}
          </button>
          <button
            className="danger-button"
            disabled={isPending || isDeletePending}
            onClick={onDeleteAccount}
            type="button"
          >
            {isDeletePending ? "Removing..." : "Remove account"}
          </button>
        </div>
      </article>
    </section>
  );
}
