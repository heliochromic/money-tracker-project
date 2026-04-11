import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteTransaction, listTransactions, Transaction } from "@/api/transactions";

type TransactionTypeFilter = "expense" | "income" | "investment";
type TransactionSort = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

type TransactionsListState = {
  transactions: Transaction[];
  categories: string[];
  typeOptions: TransactionTypeFilter[];
  totalTransactions: number;
  isLoading: boolean;
  isDeleting: boolean;
  selectedTypes: TransactionTypeFilter[];
  selectedCategories: string[];
  query: string;
  sortBy: TransactionSort;
  toggleType: (value: TransactionTypeFilter) => void;
  toggleCategory: (value: string) => void;
  clearTypes: () => void;
  clearCategories: () => void;
  setQuery: (value: string) => void;
  setSortBy: (value: TransactionSort) => void;
  onDelete: (id: number) => void;
};

export function useTransactionsList(): TransactionsListState {
  const queryClient = useQueryClient();
  const [selectedTypes, setSelectedTypes] = useState<TransactionTypeFilter[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [sortBy, setSortBy] = useState<TransactionSort>("date-desc");

  const transactionsQuery = useQuery({
    queryKey: ["transactions"],
    queryFn: () => listTransactions(),
    retry: false
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
    }, 3000);

    return () => window.clearTimeout(id);
  }, [searchQuery]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    }
  });

  const rawTransactions = transactionsQuery.data ?? [];
  const typeOptions: TransactionTypeFilter[] = ["expense", "income", "investment"];

  const categories = useMemo(() => {
    const source =
      selectedTypes.length === 0
        ? rawTransactions
        : rawTransactions.filter((transaction) => selectedTypes.includes(transaction.type as TransactionTypeFilter));

    return [...new Set(source.map((transaction) => transaction.category))].sort((left, right) => left.localeCompare(right));
  }, [rawTransactions, selectedTypes]);

  useEffect(() => {
    setSelectedCategories((current) => current.filter((category) => categories.includes(category)));
  }, [categories]);

  const toggleType = (value: TransactionTypeFilter) => {
    setSelectedTypes((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  const toggleCategory = (value: string) => {
    setSelectedCategories((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  const transactions = useMemo(() => {
    const filtered = rawTransactions.filter((transaction) => {
      if (selectedTypes.length > 0 && !selectedTypes.includes(transaction.type as TransactionTypeFilter)) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(transaction.category)) return false;
      if (!debouncedQuery) return true;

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

    return filtered.sort((left, right) => {
      if (sortBy === "date-asc") {
        return new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime();
      }
      if (sortBy === "date-desc") {
        return new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime();
      }
      if (sortBy === "amount-asc") {
        return Number(left.amount) - Number(right.amount);
      }
      return Number(right.amount) - Number(left.amount);
    });
  }, [debouncedQuery, rawTransactions, selectedCategories, selectedTypes, sortBy]);

  return {
    transactions,
    categories,
    typeOptions,
    totalTransactions: rawTransactions.length,
    isLoading: transactionsQuery.isLoading,
    isDeleting: deleteMutation.isPending,
    selectedTypes,
    selectedCategories,
    query: searchQuery,
    sortBy,
    toggleType,
    toggleCategory,
    clearTypes: () => setSelectedTypes([]),
    clearCategories: () => setSelectedCategories([]),
    setQuery: setSearchQuery,
    setSortBy,
    onDelete: (id) => deleteMutation.mutate(id)
  };
}
