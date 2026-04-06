import { useMemo, useState } from "react";

type DashboardPoint = {
  date: string;
  balance: number;
};

type DashboardMetric = {
  label: string;
  value: string;
};

type DashboardViewState = {
  activeTab: "overview" | "dashboard" | "transactions";
  currentBalance: string;
  monthlyEarnings: string;
  monthlySpendings: string;
  metrics: DashboardMetric[];
  points: DashboardPoint[];
  rangeStart: string;
  rangeEnd: string;
  setActiveTab: (tab: "overview" | "dashboard" | "transactions") => void;
  setRangeStart: (value: string) => void;
  setRangeEnd: (value: string) => void;
};

const samplePoints: DashboardPoint[] = [
  { date: "2026-03-01", balance: 6200 },
  { date: "2026-03-05", balance: 6840 },
  { date: "2026-03-09", balance: 6520 },
  { date: "2026-03-13", balance: 7380 },
  { date: "2026-03-17", balance: 7020 },
  { date: "2026-03-21", balance: 7810 },
  { date: "2026-03-25", balance: 7590 },
  { date: "2026-03-29", balance: 8240 },
  { date: "2026-04-02", balance: 8675 }
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

export function useDashboardView(): DashboardViewState {
  const [activeTab, setActiveTab] = useState<"overview" | "dashboard" | "transactions">("overview");
  const [rangeStart, setRangeStart] = useState("2026-03-01");
  const [rangeEnd, setRangeEnd] = useState("2026-04-02");

  const points = useMemo(
    () =>
      samplePoints.filter((point) => {
        return point.date >= rangeStart && point.date <= rangeEnd;
      }),
    [rangeEnd, rangeStart]
  );

  const latestBalance = points.at(-1)?.balance ?? samplePoints.at(-1)?.balance ?? 0;
  const earliestBalance = points.at(0)?.balance ?? latestBalance;
  const monthlyEarnings = Math.max(latestBalance - earliestBalance + 1240, 0);
  const monthlySpendings = Math.max(monthlyEarnings - (latestBalance - earliestBalance), 0);

  const metrics: DashboardMetric[] = [
    {
      label: "Current balance",
      value: formatCurrency(latestBalance),
    },
    {
      label: "Monthly earnings",
      value: formatCurrency(monthlyEarnings),
    },
    {
      label: "Monthly spendings",
      value: formatCurrency(monthlySpendings),
    }
  ];

  return {
    activeTab,
    currentBalance: formatCurrency(latestBalance),
    monthlyEarnings: formatCurrency(monthlyEarnings),
    monthlySpendings: formatCurrency(monthlySpendings),
    metrics,
    points,
    rangeStart,
    rangeEnd,
    setActiveTab,
    setRangeStart,
    setRangeEnd
  };
}
