import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteTransaction, listTransactions, Transaction } from "@/api/transactions";
import { DashboardMetric } from "@/features/home/types";

type DashboardPoint = {
  date: string;
  balance: number;
};

type DashboardCategoryItem = {
  category: string;
  type: "expense" | "income" | "investment";
  amount: number;
};

type DashboardTimeSeriesPoint = {
  period: string;
  income: number;
  expenses: number;
  investments: number;
};

type TransactionTypeFilter = "expense" | "income" | "investment";
type TransactionSort = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
type TimeGranularity = "day" | "week" | "month";
const DEFAULT_TYPE_OPTIONS: TransactionTypeFilter[] = ["expense", "income", "investment"];

type DashboardViewState = {
  activeTab: "overview" | "dashboard" | "transactions";
  metrics: DashboardMetric[];
  points: DashboardPoint[];
  categories: string[];
  typeOptions: TransactionTypeFilter[];
  selectedTypes: TransactionTypeFilter[];
  selectedCategories: string[];
  sortBy: TransactionSort;
  allTransactions: Transaction[];
  transactions: Transaction[];
  totalTransactions: number;
  dashboardCategories: DashboardCategoryItem[];
  dashboardTimeSeries: DashboardTimeSeriesPoint[];
  timeGranularity: TimeGranularity;
  timeGranularityOptions: TimeGranularity[];
  hasActivePlotSelection: boolean;
  rangeStart: string;
  rangeEnd: string;
  isLoading: boolean;
  isDeleting: boolean;
  setActiveTab: (tab: "overview" | "dashboard" | "transactions") => void;
  setRangeStart: (value: string) => void;
  setRangeEnd: (value: string) => void;
  setSelectedTypes: (values: TransactionTypeFilter[]) => void;
  setSelectedCategories: (values: string[]) => void;
  setTimeGranularity: (value: TimeGranularity) => void;
  setSortBy: (value: TransactionSort) => void;
  onDelete: (id: number) => void;
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

function defaultRangeStart(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function defaultRangeEnd(): string {
  return new Date().toISOString().slice(0, 10);
}

function toDayKey(timestamp: string): string {
  return timestamp.slice(0, 10);
}

function toMonthKey(timestamp: string): string {
  return `${timestamp.slice(0, 7)}-01`;
}

function toWeekKey(timestamp: string): string {
  const date = new Date(timestamp);
  const utcDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utcDate.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  utcDate.setUTCDate(utcDate.getUTCDate() + diff);
  return utcDate.toISOString().slice(0, 10);
}

function toPeriodKey(timestamp: string, granularity: TimeGranularity): string {
  if (granularity === "day") return toDayKey(timestamp);
  if (granularity === "week") return toWeekKey(timestamp);
  return toMonthKey(timestamp);
}

function sortTransactions(items: Transaction[], sortBy: TransactionSort): Transaction[] {
  return [...items].sort((left, right) => {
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
}

export function useDashboardView(): DashboardViewState {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"overview" | "dashboard" | "transactions">("overview");
  const [rangeStart, setRangeStart] = useState(defaultRangeStart);
  const [rangeEnd, setRangeEnd] = useState(defaultRangeEnd);
  const [isRangeInitialized, setIsRangeInitialized] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<TransactionTypeFilter[]>(DEFAULT_TYPE_OPTIONS);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [isCategorySelectionInitialized, setIsCategorySelectionInitialized] = useState(false);
  const [sortBy, setSortBy] = useState<TransactionSort>("date-desc");
  const [timeGranularity, setTimeGranularity] = useState<TimeGranularity>("month");
  const previousCategoriesRef = useRef<string[]>([]);

  const transactionsQuery = useQuery({
    queryKey: ["transactions"],
    queryFn: () => listTransactions(),
    retry: false
  });

  useEffect(() => {
    if (isRangeInitialized || !transactionsQuery.isFetched) return;

    const transactions = transactionsQuery.data ?? [];

    if (transactions.length === 0) {
      setIsRangeInitialized(true);
      return;
    }

    const sortedDates = transactions
      .map((transaction) => transaction.timestamp.slice(0, 10))
      .sort((left, right) => left.localeCompare(right));

    setRangeStart(sortedDates[0]);
    setRangeEnd(sortedDates[sortedDates.length - 1]);
    setIsRangeInitialized(true);
  }, [isRangeInitialized, transactionsQuery.data, transactionsQuery.isFetched]);

  useEffect(() => {
    const transactions = transactionsQuery.data ?? [];
    if (transactions.length === 0) return;

    const sortedDates = transactions
      .map((transaction) => transaction.timestamp.slice(0, 10))
      .sort((left, right) => left.localeCompare(right));

    const nextRangeStart = sortedDates[0];
    const nextRangeEnd = sortedDates[sortedDates.length - 1];

    setRangeStart((current) => (current > nextRangeStart ? nextRangeStart : current));
    setRangeEnd((current) => (current < nextRangeEnd ? nextRangeEnd : current));
  }, [transactionsQuery.data]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    }
  });

  const allTransactions = transactionsQuery.data ?? [];
  const typeOptions: TransactionTypeFilter[] = DEFAULT_TYPE_OPTIONS;
  const timeGranularityOptions: TimeGranularity[] = ["day", "week", "month"];

  const categories = useMemo(() => {
    const source =
      selectedTypes.length === 0 ? [] : allTransactions.filter((transaction) => selectedTypes.includes(transaction.type));

    return [...new Set(source.map((transaction) => transaction.category))].sort((left, right) => left.localeCompare(right));
  }, [allTransactions, selectedTypes]);

  useEffect(() => {
    setSelectedCategories((current) => current.filter((category) => categories.includes(category)));
  }, [categories]);

  useEffect(() => {
    const previousCategories = previousCategoriesRef.current;
    const hadAllCategoriesSelected =
      previousCategories.length > 0 &&
      previousCategories.every((category) => selectedCategories.includes(category)) &&
      selectedCategories.length === previousCategories.length;

    if (hadAllCategoriesSelected && categories.length > previousCategories.length) {
      setSelectedCategories(categories);
    }

    previousCategoriesRef.current = categories;
  }, [categories, selectedCategories]);

  useEffect(() => {
    if (isCategorySelectionInitialized || categories.length === 0) return;
    setSelectedCategories(categories);
    setIsCategorySelectionInitialized(true);
  }, [categories, isCategorySelectionInitialized]);

  const matchesSharedFilters = (transaction: Transaction) => {
    if (selectedTypes.length === 0 || selectedCategories.length === 0) return false;
    if (!selectedTypes.includes(transaction.type)) return false;
    if (!selectedCategories.includes(transaction.category)) return false;
    return true;
  };

  const filteredTransactions = useMemo(
    () => allTransactions.filter((transaction) => matchesSharedFilters(transaction)),
    [allTransactions, selectedCategories, selectedTypes]
  );

  const hasActivePlotSelection = selectedTypes.length > 0 && selectedCategories.length > 0;

  const rangedTransactions = useMemo(
    () =>
      filteredTransactions.filter((transaction) => {
        const day = toDayKey(transaction.timestamp);
        return day >= rangeStart && day <= rangeEnd;
      }),
    [filteredTransactions, rangeEnd, rangeStart]
  );

  const sortedTransactions = useMemo(
    () => sortTransactions(rangedTransactions, sortBy),
    [rangedTransactions, sortBy]
  );

  const metrics = useMemo<DashboardMetric[]>(() => {
    const income = rangedTransactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
    const expenses = rangedTransactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
    const investments = rangedTransactions
      .filter((transaction) => transaction.type === "investment")
      .reduce((sum, transaction) => sum + Number(transaction.amount), 0);

    return [
      {
        label: "Net balance",
        value: formatCurrency(income - expenses - investments)
      },
      {
        label: "Total income",
        value: formatCurrency(income)
      },
      {
        label: "Total expenses",
        value: formatCurrency(expenses)
      }
    ];
  }, [rangedTransactions]);

  const points = useMemo<DashboardPoint[]>(() => {
    const byPeriod = new Map<string, { income: number; expenses: number; investments: number }>();

    for (const transaction of rangedTransactions) {
      const period = toPeriodKey(transaction.timestamp, timeGranularity);
      const current = byPeriod.get(period) ?? { income: 0, expenses: 0, investments: 0 };
      current[transaction.type === "income" ? "income" : transaction.type === "expense" ? "expenses" : "investments"] += Number(transaction.amount);
      byPeriod.set(period, current);
    }

    return [...byPeriod.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([date, totals]) => ({
        date,
        balance: totals.income - totals.expenses - totals.investments
      }));
  }, [rangedTransactions, timeGranularity]);

  const dashboardTimeSeries = useMemo<DashboardTimeSeriesPoint[]>(() => {
    const byPeriod = new Map<string, { income: number; expenses: number; investments: number }>();

    for (const transaction of rangedTransactions) {
      const period = toPeriodKey(transaction.timestamp, timeGranularity);
      const current = byPeriod.get(period) ?? { income: 0, expenses: 0, investments: 0 };
      current[transaction.type === "income" ? "income" : transaction.type === "expense" ? "expenses" : "investments"] += Number(transaction.amount);
      byPeriod.set(period, current);
    }

    return [...byPeriod.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([period, totals]) => ({
        period,
        income: totals.income,
        expenses: totals.expenses,
        investments: totals.investments
      }));
  }, [rangedTransactions, timeGranularity]);

  const dashboardCategories = useMemo<DashboardCategoryItem[]>(() => {
    const grouped = new Map<string, DashboardCategoryItem>();

    for (const transaction of rangedTransactions) {
      const key = `${transaction.type}-${transaction.category}`;
      const current = grouped.get(key) ?? {
        category: transaction.category,
        type: transaction.type,
        amount: 0
      };
      current.amount += Number(transaction.amount);
      grouped.set(key, current);
    }

    return [...grouped.values()].sort((left, right) => right.amount - left.amount);
  }, [rangedTransactions]);

  return {
    activeTab,
    metrics,
    points,
    categories,
    typeOptions,
    selectedTypes,
    selectedCategories,
    sortBy,
    allTransactions,
    transactions: sortedTransactions,
    totalTransactions: allTransactions.length,
    dashboardCategories,
    dashboardTimeSeries,
    timeGranularity,
    timeGranularityOptions,
    hasActivePlotSelection,
    rangeStart,
    rangeEnd,
    isLoading: transactionsQuery.isLoading,
    isDeleting: deleteMutation.isPending,
    setActiveTab,
    setRangeStart: (value) => {
      setIsRangeInitialized(true);
      setRangeStart(value);
    },
    setRangeEnd: (value) => {
      setIsRangeInitialized(true);
      setRangeEnd(value);
    },
    setSelectedTypes,
    setSelectedCategories,
    setTimeGranularity,
    setSortBy,
    onDelete: (id) => deleteMutation.mutate(id)
  };
}
