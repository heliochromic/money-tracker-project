import { useEffect, useState } from "react";

import { MetricCard } from "@/components/metric-card";
import { DashboardMetric } from "@/features/home/types";

type DashboardOverviewProps = {
  activeTab: "overview" | "dashboard" | "transactions";
  currentBalance: string;
  monthlyEarnings: string;
  monthlySpendings: string;
  metrics: DashboardMetric[];
  points: Array<{
    date: string;
    balance: number;
  }>;
  rangeStart: string;
  rangeEnd: string;
  setActiveTab: (tab: "overview" | "dashboard" | "transactions") => void;
  setRangeStart: (value: string) => void;
  setRangeEnd: (value: string) => void;
};

export function DashboardOverview({
  activeTab,
  currentBalance,
  monthlyEarnings,
  monthlySpendings,
  metrics,
  points,
  rangeStart,
  rangeEnd,
  setActiveTab,
  setRangeStart,
  setRangeEnd
}: DashboardOverviewProps) {
  const [isRangeOpen, setIsRangeOpen] = useState(false);
  const [draftRangeStart, setDraftRangeStart] = useState(rangeStart);
  const [draftRangeEnd, setDraftRangeEnd] = useState(rangeEnd);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const chartWidth = 760;
  const chartHeight = 300;
  const chartPadding = {
    top: 20,
    right: 28,
    bottom: 20,
    left: 12
  };
  const values = points.map((point) => point.balance);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const spread = Math.max(maxValue - minValue, 1);
  const innerWidth = chartWidth - chartPadding.left - chartPadding.right;
  const innerHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const path = points
    .map((point, index) => {
      const x = chartPadding.left + (index / Math.max(points.length - 1, 1)) * innerWidth;
      const y =
        chartPadding.top + innerHeight - ((point.balance - minValue) / spread) * innerHeight;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
  const rangeLabel = `${new Date(rangeStart).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  })} - ${new Date(rangeEnd).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  })}`;

  useEffect(() => {
    if (!rangeError) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setRangeError(null);
    }, 10_000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [rangeError]);

  const applyRange = () => {
    if (draftRangeStart > draftRangeEnd) {
      setRangeError("Start date cannot be later than end date.");
      return;
    }
    setRangeError(null);
    setRangeStart(draftRangeStart);
    setRangeEnd(draftRangeEnd);
    setIsRangeOpen(false);
  };

  return (
    <div className="stack dashboard-overview">
      <section className="dashboard-switcher">
        <button
          className={activeTab === "overview" ? "dashboard-tab active" : "dashboard-tab"}
          onClick={() => setActiveTab("overview")}
          type="button"
        >
          Overview
        </button>
        <button
          className={activeTab === "dashboard" ? "dashboard-tab active" : "dashboard-tab"}
          onClick={() => setActiveTab("dashboard")}
          type="button"
        >
          Dashboard
        </button>
        <button
          className={activeTab === "transactions" ? "dashboard-tab active" : "dashboard-tab"}
          onClick={() => setActiveTab("transactions")}
          type="button"
        >
          Transactions
        </button>
      </section>
      {activeTab === "overview" ? (
        <>
      <section className="metric-grid">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>
      <section className="surface-card chart-card">
        <div className="chart-card-head">
          <div>
            <p className="section-label">Trend</p>
            <h3 className="surface-title">Balance line</h3>
          </div>
          <div className="range-picker">
            <button
              className="range-trigger"
              onClick={() => {
                setDraftRangeStart(rangeStart);
                setDraftRangeEnd(rangeEnd);
                setIsRangeOpen((current) => !current);
              }}
              type="button"
            >
              <span className="range-trigger-label">Selected range</span>
              <strong>{rangeLabel}</strong>
            </button>
            {isRangeOpen ? (
              <div className="range-popover">
                <label className="field">
                  <span>From</span>
                  <input
                    onChange={(event) => setDraftRangeStart(event.target.value)}
                    type="date"
                    value={draftRangeStart}
                  />
                </label>
                <label className="field">
                  <span>To</span>
                  <input
                    onChange={(event) => setDraftRangeEnd(event.target.value)}
                    type="date"
                    value={draftRangeEnd}
                  />
                </label>
                <button
                  className="secondary-button"
                  onClick={applyRange}
                  type="button"
                >
                  Apply range
                </button>
              </div>
            ) : null}
          </div>
        </div>
        <div className="chart-shell">
          <svg className="line-chart" viewBox={`0 0 ${chartWidth} ${chartHeight}`} xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="balanceLine" x1="0%" x2="100%" y1="0%" y2="0%">
                <stop offset="0%" stopColor="#7eae8b" />
                <stop offset="100%" stopColor="#112117" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3].map((step) => {
              const y = chartPadding.top + step * (innerHeight / 3);
              return (
                <line
                  key={step}
                  stroke="rgba(17, 33, 23, 0.1)"
                  strokeDasharray="6 8"
                  x1={chartPadding.left}
                  x2={chartWidth - chartPadding.right}
                  y1={y}
                  y2={y}
                />
              );
            })}
            <path d={path} fill="none" stroke="url(#balanceLine)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6" />
            {points.map((point, index) => {
              const x = chartPadding.left + (index / Math.max(points.length - 1, 1)) * innerWidth;
              const y =
                chartPadding.top + innerHeight - ((point.balance - minValue) / spread) * innerHeight;
              return <circle key={point.date} cx={x} cy={y} fill="#112117" r="6" />;
            })}
          </svg>
          <div className="chart-axis">
            {points.map((point) => (
              <span key={point.date}>{new Date(point.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
            ))}
          </div>
        </div>
      </section>
        </>
      ) : null}
      {activeTab === "dashboard" ? (
        <section className="surface-card">
          <p className="section-label">Dashboard</p>
          <h3 className="surface-title">Operational board</h3>
          <p className="surface-copy">
            Reserve this section for account-level cards, category breakdowns, and cash-flow alerts.
          </p>
        </section>
      ) : null}
      {activeTab === "transactions" ? (
        <section className="surface-card">
          <p className="section-label">Transactions</p>
          <h3 className="surface-title">Ledger feed</h3>
          <p className="surface-copy">
            Use this section for the transaction list, filters, search, and category drill-down.
          </p>
        </section>
      ) : null}
      {rangeError ? (
        <div className="range-error-toast" role="alert">
          <strong>Invalid range</strong>
          <span>{rangeError}</span>
          <button
            aria-label="Dismiss error"
            className="range-error-close"
            onClick={() => setRangeError(null)}
            type="button"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
