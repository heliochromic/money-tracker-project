import { useEffect, useState } from "react";

import { MetricCard } from "@/components/metric-card";
import { DashboardStats } from "@/features/home/components/dashboard-stats";
import { TransactionList } from "@/features/home/components/transaction-list";
import { DashboardMetric } from "@/features/home/types";

type DashboardOverviewProps = {
  activeTab: "overview" | "dashboard" | "transactions";
  metrics: DashboardMetric[];
  points: Array<{ date: string; balance: number }>;
  rangeStart: string;
  rangeEnd: string;
  setActiveTab: (tab: "overview" | "dashboard" | "transactions") => void;
  setRangeStart: (value: string) => void;
  setRangeEnd: (value: string) => void;
};

function compactCurrency(value: number): string {
  if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  return `$${Math.round(value)}`;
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

  const path = points
    .map((point, index) => {
      const x = chartPadding.left + (index / Math.max(points.length - 1, 1)) * innerWidth;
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

  useEffect(() => {
    if (!rangeError) return;
    const id = window.setTimeout(() => setRangeError(null), 10_000);
    return () => window.clearTimeout(id);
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
                    setIsRangeOpen((v) => !v);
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
                      <input onChange={(e) => setDraftRangeStart(e.target.value)} type="date" value={draftRangeStart} />
                    </label>
                    <label className="field">
                      <span>To</span>
                      <input onChange={(e) => setDraftRangeEnd(e.target.value)} type="date" value={draftRangeEnd} />
                    </label>
                    <button className="secondary-button" onClick={applyRange} type="button">
                      Apply range
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
            <div className="chart-shell">
              {points.length === 0 ? (
                <p className="surface-copy">No data for the selected range.</p>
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
                      const x = chartPadding.left + (hoveredIdx / Math.max(points.length - 1, 1)) * innerWidth;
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
                      const x = chartPadding.left + (index / Math.max(points.length - 1, 1)) * innerWidth;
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
                      const x = chartPadding.left + (hoveredIdx / Math.max(points.length - 1, 1)) * innerWidth;
                      const y = chartPadding.top + innerHeight - ((point.balance - minValue) / spread) * innerHeight;
                      return (
                        <SvgTooltip
                          chartWidth={chartWidth}
                          lines={[
                            new Date(point.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
                            `Net: ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(point.balance)}`
                          ]}
                          x={x}
                          y={y}
                        />
                      );
                    })()}
                  </svg>
                  <div className="chart-axis">
                    {points.map((point) => (
                      <span key={point.date}>
                        {new Date(point.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "dashboard" ? (
        <DashboardStats rangeEnd={rangeEnd} rangeStart={rangeStart} />
      ) : null}

      {activeTab === "transactions" ? (
        <TransactionList />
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
