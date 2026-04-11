import { useEffect, useState } from "react";

import { MetricCard } from "@/components/metric-card";
import { DashboardStats } from "@/features/home/components/dashboard-stats";
import { TransactionList } from "@/features/home/components/transaction-list";
import { DashboardMetric } from "@/features/home/types";

type DashboardOverviewProps = {
  activeTab: "overview" | "dashboard" | "transactions";
  metrics: DashboardMetric[];
  points: Array<{ date: string; balance: number }>;
  categories: string[];
  typeOptions: Array<"expense" | "income" | "investment">;
  selectedTypes: Array<"expense" | "income" | "investment">;
  selectedCategories: string[];
  sortBy: "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
  allTransactions: Array<{
    id: number;
    user_id: string;
    type: "expense" | "income" | "investment";
    name: string;
    description: string;
    category: string;
    amount: string;
    notes: string | null;
    timestamp: string;
    updated_at: string;
  }>;
  transactions: Array<{
    id: number;
    user_id: string;
    type: "expense" | "income" | "investment";
    name: string;
    description: string;
    category: string;
    amount: string;
    notes: string | null;
    timestamp: string;
    updated_at: string;
  }>;
  totalTransactions: number;
  dashboardCategories: Array<{ category: string; type: "expense" | "income" | "investment"; amount: number }>;
  dashboardTimeSeries: Array<{ period: string; income: number; expenses: number; investments: number }>;
  timeGranularity: "day" | "week" | "month";
  timeGranularityOptions: Array<"day" | "week" | "month">;
  hasActivePlotSelection: boolean;
  rangeStart: string;
  rangeEnd: string;
  isLoading: boolean;
  isDeleting: boolean;
  setActiveTab: (tab: "overview" | "dashboard" | "transactions") => void;
  setRangeStart: (value: string) => void;
  setRangeEnd: (value: string) => void;
  setSelectedTypes: (values: Array<"expense" | "income" | "investment">) => void;
  setSelectedCategories: (values: string[]) => void;
  setTimeGranularity: (value: "day" | "week" | "month") => void;
  setSortBy: (value: "date-desc" | "date-asc" | "amount-desc" | "amount-asc") => void;
  onDelete: (id: number) => void;
};

function compactCurrency(value: number): string {
  if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  return `$${Math.round(value)}`;
}

function parseDateKey(date: string): number {
  return new Date(`${date}T00:00:00Z`).getTime();
}

function pickTickIndices(length: number, maxTicks = 6): number[] {
  if (length <= maxTicks) return Array.from({ length }, (_, index) => index);
  const step = (length - 1) / (maxTicks - 1);
  return Array.from({ length: maxTicks }, (_, index) => Math.round(index * step));
}

function formatPeriodLabel(period: string, granularity: "day" | "week" | "month"): string {
  const date = new Date(`${period}T00:00:00Z`);
  if (granularity === "day") {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  if (granularity === "week") {
    return `Week of ${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  }
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function formatPeriodTick(period: string, granularity: "day" | "week" | "month"): string {
  const date = new Date(`${period}T00:00:00Z`);
  if (granularity === "month") {
    return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

type TooltipProps = {
  x: number;
  y: number;
  lines: string[];
  chartWidth: number;
};

function SvgTooltip({ x, y, lines, chartWidth }: TooltipProps) {
  const W = 140;
  const lineH = 16;
  const pad = 8;
  const H = lines.length * lineH + pad * 2;
  const tx = Math.min(Math.max(x - W / 2, 4), chartWidth - W - 4);
  const ty = y - H - 12 < 0 ? y + 12 : y - H - 12;
  return (
    <g style={{ pointerEvents: "none" }}>
      <rect
        fill="white"
        height={H}
        rx={6}
        stroke="rgba(17,33,23,0.12)"
        strokeWidth={1}
        width={W}
        x={tx}
        y={ty}
        filter="drop-shadow(0 2px 6px rgba(0,0,0,0.10))"
      />
      {lines.map((line, i) => (
        <text
          dominantBaseline="middle"
          fill="#112117"
          fontFamily="Manrope, sans-serif"
          fontSize="11"
          fontWeight={i === 0 ? "700" : "500"}
          key={i}
          x={tx + pad}
          y={ty + pad + lineH * i + lineH / 2}
        >
          {line}
        </text>
      ))}
    </g>
  );
}

export function DashboardOverview({
  activeTab,
  metrics,
  points,
  categories,
  typeOptions,
  selectedTypes,
  selectedCategories,
  sortBy,
  allTransactions,
  transactions,
  totalTransactions,
  dashboardCategories,
  dashboardTimeSeries,
  timeGranularity,
  timeGranularityOptions,
  hasActivePlotSelection,
  rangeStart,
  rangeEnd,
  isLoading,
  isDeleting,
  setActiveTab,
  setRangeStart,
  setRangeEnd,
  setSelectedTypes,
  setSelectedCategories,
  setTimeGranularity,
  setSortBy,
  onDelete
}: DashboardOverviewProps) {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [draftRangeStart, setDraftRangeStart] = useState(rangeStart);
  const [draftRangeEnd, setDraftRangeEnd] = useState(rangeEnd);
  const [draftSelectedTypes, setDraftSelectedTypes] = useState(selectedTypes);
  const [draftSelectedCategories, setDraftSelectedCategories] = useState(selectedCategories);
  const [draftTimeGranularity, setDraftTimeGranularity] = useState(timeGranularity);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Chart dimensions
  const chartWidth = 760;
  const chartHeight = 300;
  const chartPadding = { top: 20, right: 28, bottom: 24, left: 58 };
  const innerWidth = chartWidth - chartPadding.left - chartPadding.right;
  const innerHeight = chartHeight - chartPadding.top - chartPadding.bottom;

  const values = points.map((p) => p.balance);
  const minValue = points.length ? Math.min(...values) : 0;
  const maxValue = points.length ? Math.max(...values) : 0;
  const spread = Math.max(maxValue - minValue, 1);
  const pointTimes = points.map((point) => parseDateKey(point.date));
  const minPointTime = pointTimes.length ? Math.min(...pointTimes) : 0;
  const maxPointTime = pointTimes.length ? Math.max(...pointTimes) : 0;
  const pointTimeSpread = Math.max(maxPointTime - minPointTime, 1);
  const xForPoint = (date: string) =>
    points.length <= 1
      ? chartPadding.left + innerWidth / 2
      : chartPadding.left + ((parseDateKey(date) - minPointTime) / pointTimeSpread) * innerWidth;

  const path = points
    .map((point, index) => {
      const x = xForPoint(point.date);
      const y = chartPadding.top + innerHeight - ((point.balance - minValue) / spread) * innerHeight;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");

  // Y-axis ticks
  const yTicks = [0, 1, 2, 3, 4].map((i) => {
    const value = minValue + (i / 4) * spread;
    const y = chartPadding.top + innerHeight - (i / 4) * innerHeight;
    return { value, y };
  });

  const rangeLabel = `${new Date(rangeStart).toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${new Date(rangeEnd).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  const lineChartTickIndices = pickTickIndices(points.length);
  const modalCategories = [...new Set(
    allTransactions
      .filter((transaction) => draftSelectedTypes.includes(transaction.type))
      .map((transaction) => transaction.category)
  )].sort((left, right) => left.localeCompare(right));

  useEffect(() => {
    if (!rangeError) return;
    const id = window.setTimeout(() => setRangeError(null), 10_000);
    return () => window.clearTimeout(id);
  }, [rangeError]);

  useEffect(() => {
    setDraftSelectedCategories((current) => current.filter((category) => modalCategories.includes(category)));
  }, [isFiltersOpen, modalCategories]);

  const applyRange = () => {
    if (draftRangeStart > draftRangeEnd) {
      setRangeError("Start date cannot be later than end date.");
      return;
    }
    setRangeError(null);
    setRangeStart(draftRangeStart);
    setRangeEnd(draftRangeEnd);
    setSelectedTypes(draftSelectedTypes);
    setSelectedCategories(draftSelectedCategories);
    setTimeGranularity(draftTimeGranularity);
    setIsFiltersOpen(false);
  };

  const updateDraftRangeStart = (value: string) => {
    if (value > draftRangeEnd) {
      setRangeError("Start date cannot be later than end date.");
      return;
    }
    setRangeError(null);
    setDraftRangeStart(value);
  };

  const updateDraftRangeEnd = (value: string) => {
    if (value < draftRangeStart) {
      setRangeError("End date cannot be earlier than start date.");
      return;
    }
    setRangeError(null);
    setDraftRangeEnd(value);
  };

  const openFilters = () => {
    setRangeError(null);
    setDraftRangeStart(rangeStart);
    setDraftRangeEnd(rangeEnd);
    setDraftSelectedTypes(selectedTypes);
    setDraftSelectedCategories(selectedCategories);
    setDraftTimeGranularity(timeGranularity);
    setIsFiltersOpen(true);
  };

  const toggleDraftType = (value: "expense" | "income" | "investment") => {
    setDraftSelectedTypes((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  const toggleDraftCategory = (value: string) => {
    setDraftSelectedCategories((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  return (
    <div className="stack dashboard-overview">
      <section className="dashboard-toolbar">
        <div className="dashboard-switcher">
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
        </div>
        <button className="dashboard-filter-trigger" onClick={openFilters} type="button">
          Filters
          <strong>{selectedTypes.length + selectedCategories.length}</strong>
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
              <div className="range-trigger" aria-label={`Selected range ${rangeLabel}`}>
                <span className="range-trigger-label">Selected range</span>
                <strong>{rangeLabel}</strong>
              </div>
            </div>
            <div className="chart-shell">
              {!hasActivePlotSelection ? (
                <p className="surface-copy chart-empty-state">Select a type and category to see the chart.</p>
              ) : points.length === 0 ? (
                <p className="surface-copy chart-empty-state">No data for the selected range.</p>
              ) : (
                <>
                  <svg
                    className="line-chart"
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    xmlns="http://www.w3.org/2000/svg"
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <defs>
                      <linearGradient id="balanceLine" x1="0%" x2="100%" y1="0%" y2="0%">
                        <stop offset="0%" stopColor="#7eae8b" />
                        <stop offset="100%" stopColor="#112117" />
                      </linearGradient>
                    </defs>

                    {/* Grid lines + Y-axis labels */}
                    {yTicks.map(({ value, y }) => (
                      <g key={y}>
                        <line
                          stroke="rgba(17, 33, 23, 0.08)"
                          strokeDasharray="6 8"
                          x1={chartPadding.left}
                          x2={chartWidth - chartPadding.right}
                          y1={y}
                          y2={y}
                        />
                        <text
                          dominantBaseline="middle"
                          fill="rgba(17,33,23,0.45)"
                          fontFamily="Manrope, sans-serif"
                          fontSize="10"
                          textAnchor="end"
                          x={chartPadding.left - 6}
                          y={y}
                        >
                          {compactCurrency(value)}
                        </text>
                      </g>
                    ))}

                    {/* Vertical crosshair on hover */}
                    {hoveredIdx !== null && (() => {
                      const x = xForPoint(points[hoveredIdx].date);
                      return (
                        <line
                          stroke="rgba(17,33,23,0.15)"
                          strokeDasharray="4 4"
                          x1={x} x2={x}
                          y1={chartPadding.top}
                          y2={chartPadding.top + innerHeight}
                        />
                      );
                    })()}

                    {/* Line path */}
                    <path d={path} fill="none" stroke="url(#balanceLine)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6" />

                    {/* Data point circles with hover targets */}
                    {points.map((point, index) => {
                      const x = xForPoint(point.date);
                      const y = chartPadding.top + innerHeight - ((point.balance - minValue) / spread) * innerHeight;
                      const isHovered = hoveredIdx === index;
                      return (
                        <g key={point.date}>
                          {/* Invisible larger hit area */}
                          <circle
                            cx={x} cy={y} r={16}
                            fill="transparent"
                            onMouseEnter={() => setHoveredIdx(index)}
                          />
                          <circle cx={x} cy={y} fill="#112117" r={isHovered ? 8 : 6} style={{ transition: "r 0.1s" }} />
                          {isHovered && (
                            <circle cx={x} cy={y} fill="none" r={12} stroke="#112117" strokeWidth={2} opacity={0.2} />
                          )}
                        </g>
                      );
                    })}

                    {/* Tooltip */}
                    {hoveredIdx !== null && (() => {
                      const point = points[hoveredIdx];
                      const x = xForPoint(point.date);
                      const y = chartPadding.top + innerHeight - ((point.balance - minValue) / spread) * innerHeight;
                      return (
                        <SvgTooltip
                          chartWidth={chartWidth}
                          lines={[
                            formatPeriodLabel(point.date, timeGranularity),
                            `Net: ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(point.balance)}`
                          ]}
                          x={x}
                          y={y}
                        />
                      );
                    })()}

                    {lineChartTickIndices.map((index) => {
                      const point = points[index];
                      const x = xForPoint(point.date);
                      return (
                        <text
                          key={point.date}
                          fill="rgba(17,33,23,0.55)"
                          fontFamily="Manrope, sans-serif"
                          fontSize="10"
                          textAnchor="middle"
                          x={x}
                          y={chartHeight - 4}
                        >
                          {formatPeriodTick(point.date, timeGranularity)}
                        </text>
                      );
                    })}
                  </svg>
                </>
              )}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "dashboard" ? (
        <DashboardStats
          categories={dashboardCategories}
          granularity={timeGranularity}
          hasActivePlotSelection={hasActivePlotSelection}
          timeSeries={dashboardTimeSeries}
        />
      ) : null}

      {activeTab === "transactions" ? (
        <TransactionList
          isDeleting={isDeleting}
          isLoading={isLoading}
          onDelete={onDelete}
          setSortBy={setSortBy}
          sortBy={sortBy}
          totalTransactions={totalTransactions}
          transactions={transactions}
        />
      ) : null}

      {isFiltersOpen ? (
        <div className="dashboard-dialog-backdrop" onClick={() => setIsFiltersOpen(false)} role="presentation">
          <div
            className="dashboard-dialog"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Transaction filters"
          >
            <div className="dashboard-dialog-head">
              <div>
                <p className="section-label">Filters</p>
                <h3 className="surface-title">Refine all tabs</h3>
              </div>
              <button aria-label="Close filters" className="range-error-close" onClick={() => setIsFiltersOpen(false)} type="button">
                ×
              </button>
            </div>
            <div className="transaction-filter-grid">
              <div className="transaction-filter-card transaction-filter-card-range">
                <div className="transaction-filter-head">
                  <span>Selected range</span>
                </div>
                <div className="transaction-range-fields">
                  <label className="field">
                    <span>From</span>
                    <input
                      max={draftRangeEnd}
                      onChange={(e) => updateDraftRangeStart(e.target.value)}
                      type="date"
                      value={draftRangeStart}
                    />
                  </label>
                  <label className="field">
                    <span>To</span>
                    <input
                      min={draftRangeStart}
                      onChange={(e) => updateDraftRangeEnd(e.target.value)}
                      type="date"
                      value={draftRangeEnd}
                    />
                  </label>
                </div>
              </div>
              <div className="transaction-filter-card transaction-filter-card-granularity">
                <div className="transaction-filter-head">
                  <span>Grouping</span>
                </div>
                <div className="transaction-chip-group">
                  {timeGranularityOptions.map((option) => (
                    <button
                      className={draftTimeGranularity === option ? "transaction-chip active" : "transaction-chip"}
                      key={option}
                      onClick={() => setDraftTimeGranularity(option)}
                      type="button"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
              <div className="transaction-filter-card">
                <div className="transaction-filter-head">
                  <span>Type</span>
                  <button className="transaction-clear" onClick={() => setDraftSelectedTypes([])} type="button">
                    Clear
                  </button>
                </div>
                <div className="transaction-chip-group transaction-chip-group-column">
                  {typeOptions.map((type) => (
                    <button
                      className={draftSelectedTypes.includes(type) ? "transaction-chip active" : "transaction-chip"}
                      key={type}
                      onClick={() => toggleDraftType(type)}
                      type="button"
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div className="transaction-filter-card">
                <div className="transaction-filter-head">
                  <span>Category</span>
                  <button className="transaction-clear" onClick={() => setDraftSelectedCategories([])} type="button">
                    Clear
                  </button>
                </div>
                <div className="transaction-chip-group transaction-chip-group-fill">
                  {modalCategories.length === 0 ? (
                    <span className="transaction-filter-empty">No categories for selected types.</span>
                  ) : (
                    modalCategories.map((category) => (
                      <button
                        className={draftSelectedCategories.includes(category) ? "transaction-chip active" : "transaction-chip"}
                        key={category}
                        onClick={() => toggleDraftCategory(category)}
                        type="button"
                      >
                        {category}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
            <button className="secondary-button" onClick={applyRange} type="button">
              Apply filters
            </button>
          </div>
        </div>
      ) : null}

      {rangeError ? (
        <div className="range-error-toast" role="alert">
          <strong>Invalid range</strong>
          <span>{rangeError}</span>
          <button aria-label="Dismiss error" className="range-error-close" onClick={() => setRangeError(null)} type="button">
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
