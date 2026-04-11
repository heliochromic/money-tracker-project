import { useTransactionsList } from "@/features/home/hooks/use-transactions-list";

export function TransactionList() {
  const { transactions, isLoading, isDeleting, onDelete } = useTransactionsList();

  return (
    <section className="surface-card">
      <p className="section-label">Transactions</p>
      <h3 className="surface-title">Ledger feed</h3>
      {isLoading ? (
        <p className="surface-copy">Loading...</p>
      ) : transactions.length === 0 ? (
        <p className="surface-copy">No transactions yet. Add one using the sidebar.</p>
      ) : (
        <div className="transaction-list">
          {transactions.map((tx) => (
            <div className="transaction-row" key={tx.id}>
              <div className="transaction-row-meta">
                <span className={`transaction-badge badge-${tx.type}`}>{tx.type}</span>
                <span className="transaction-category">{tx.category}</span>
                <span className="transaction-name">{tx.name}</span>
              </div>
              <div className="transaction-row-end">
                <span className="transaction-amount">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD"
                  }).format(Number(tx.amount))}
                </span>
                <span className="transaction-date">
                  {new Date(tx.timestamp).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric"
                  })}
                </span>
                <button
                  aria-label={`Delete ${tx.name}`}
                  className="transaction-delete"
                  disabled={isDeleting}
                  onClick={() => {
                    if (window.confirm(`Delete "${tx.name}"?`)) {
                      onDelete(tx.id);
                    }
                  }}
                  type="button"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
