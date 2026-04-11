import { useEffect, useMemo, useState } from "react";

import { Transaction } from "@/api/transactions";

type TransactionSort = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

type Props = {
  transactions: Transaction[];
  totalTransactions: number;
  isLoading: boolean;
  isDeleting: boolean;
  sortBy: TransactionSort;
  setSortBy: (value: TransactionSort) => void;
  onDelete: (id: number) => void;
};

export function TransactionList({
  transactions,
  totalTransactions,
  isLoading,
  isDeleting,
  sortBy,
  setSortBy,
  onDelete
}: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
    }, 1000);

    return () => window.clearTimeout(id);
  }, [searchQuery]);

  const visibleTransactions = useMemo(() => {
    if (!debouncedQuery) return transactions;

    return transactions.filter((transaction) => {
      const haystack = [
        transaction.name,
        transaction.description,
        transaction.category,
        transaction.type
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(debouncedQuery);
    });
  }, [debouncedQuery, transactions]);

  return (
    <section className="surface-card">
      <div className="transaction-heading">
        <div>
          <p className="section-label">Transactions</p>
          <h3 className="surface-title">Ledger feed</h3>
        </div>
        <label className="field transaction-sort-inline">
          <select className="select-input" onChange={(event) => setSortBy(event.target.value as TransactionSort)} value={sortBy}>
            <option value="date-desc">Newest</option>
            <option value="date-asc">Oldest</option>
            <option value="amount-desc">Amount high</option>
            <option value="amount-asc">Amount low</option>
          </select>
        </label>
      </div>
      <label className="field transaction-search">
        <input
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Name, description, category..."
          type="text"
          value={searchQuery}
        />
      </label>
      {isLoading ? (
        <p className="surface-copy">Loading...</p>
      ) : visibleTransactions.length === 0 ? (
        <p className="surface-copy chart-empty-state">
          {totalTransactions === 0 ? "No transactions yet. Add one using the sidebar." : "No transactions match the current filters."}
        </p>
      ) : (
        <div className="transaction-list">
          {visibleTransactions.map((tx) => (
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
