import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getStatsSummary, getStatsTimeSeries } from "@/api/stats";
import { DashboardMetric } from "@/features/home/types";

type DashboardPoint = {
  date: string;
  balance: number;
};

type DashboardViewState = {
  activeTab: "overview" | "dashboard" | "transactions";
  metrics: DashboardMetric[];
  points: DashboardPoint[];
  rangeStart: string;
  rangeEnd: string;
  setActiveTab: (tab: "overview" | "dashboard" | "transactions") => void;
  setRangeStart: (value: string) => void;
  setRangeEnd: (value: string) => void;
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

export function useDashboardView(): DashboardViewState {
  const [activeTab, setActiveTab] = useState<"overview" | "dashboard" | "transactions">("overview");
  const [rangeStart, setRangeStart] = useState(defaultRangeStart);
  const [rangeEnd, setRangeEnd] = useState(defaultRangeEnd);

  const summaryQuery = useQuery({
    queryKey: ["stats", "summary", rangeStart, rangeEnd],
    queryFn: () => getStatsSummary({ date_from: rangeStart, date_to: rangeEnd }),
    retry: false
  });

  const timeSeriesQuery = useQuery({
    queryKey: ["stats", "time-series", rangeStart, rangeEnd],
    queryFn: () => getStatsTimeSeries({ granularity: "day", date_from: rangeStart, date_to: rangeEnd }),
    retry: false
  });

  const summary = summaryQuery.data;

  const metrics: DashboardMetric[] = [
    {
      label: "Net balance",
      value: summary ? formatCurrency(Number(summary.net_balance)) : "—"
    },
    {
      label: "Total income",
      value: summary ? formatCurrency(Number(summary.total_income)) : "—"
    },
    {
      label: "Total expenses",
      value: summary ? formatCurrency(Number(summary.total_expenses)) : "—"
    }
  ];

  const points: DashboardPoint[] = (timeSeriesQuery.data ?? []).map((point) => ({
    date: point.period.slice(0, 10),
    balance: Number(point.income) - Number(point.expenses) - Number(point.investments)
  }));

  return {
    activeTab,
    metrics,
    points,
    rangeStart,
    rangeEnd,
    setActiveTab,
    setRangeStart,
    setRangeEnd
  };
}
