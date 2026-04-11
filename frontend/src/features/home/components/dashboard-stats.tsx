import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getStatsByCategory, getStatsTimeSeries } from "@/api/stats";

type Props = {
  rangeStart: string;
  rangeEnd: string;
};

const BAR_COLORS = {
  income: "#7eae8b",
  expenses: "#8a2828",
  investments: "#2f3c34"
};

type HoveredBar = {
  x: number;
  y: number;
  label: string;
  amount: number;
  color: string;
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

export function DashboardStats({ rangeStart, rangeEnd }: Props) {
  const [hoveredBar, setHoveredBar] = useState<HoveredBar | null>(null);

  const timeSeriesQuery = useQuery({
    queryKey: ["stats", "time-series-dashboard", rangeStart, rangeEnd],
    queryFn: () =>
      getStatsTimeSeries({ granularity: "month", date_from: rangeStart, date_to: rangeEnd }),
    retry: false
  });

  const categoryQuery = useQuery({
    queryKey: ["stats", "by-category", "all", rangeStart, rangeEnd],
    queryFn: () => getStatsByCategory({ date_from: rangeStart, date_to: rangeEnd }),
    retry: false
  });

  const timeSeries = timeSeriesQuery.data ?? [];
  const categories = categoryQuery.data ?? [];

  // ── Bar chart geometry ──────────────────────────────────────
  const chartWidth = 720;
  const chartHeight = 240;
  const padLeft = 56;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 28;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const allValues = timeSeries.flatMap((p) => [
    Number(p.income),
    Number(p.expenses),
    Number(p.investments)
  ]);
  const maxVal = Math.max(...allValues, 1);

  const groupCount = timeSeries.length;
  const barGroupWidth = groupCount > 0 ? innerW / groupCount : 0;
  const barPad = barGroupWidth * 0.15;
  const barWidth = groupCount > 0 ? (barGroupWidth - barPad * 2) / 3 : 0;

  // Y-axis ticks
  const yTicks = [0, 1, 2, 3, 4].map((i) => ({
    value: (i / 4) * maxVal,
    y: padTop + innerH - (i / 4) * innerH
  }));

  // ── Category chart geometry ─────────────────────────────────
  const maxCategoryAmount = Math.max(...categories.map((c) => Number(c.amount)), 1);

  return (
    <div className="stack">
      {/* Grouped bar chart — income / expenses / investments per month */}
      <section className="surface-card">
        <p className="section-label">Trend</p>
        <h3 className="surface-title">Income vs Expenses vs Investments</h3>
        <div className="chart-legend">
          <span className="legend-item">
            <span className="legend-dot" style={{ background: BAR_COLORS.income }} />Income
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: BAR_COLORS.expenses }} />Expenses
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: BAR_COLORS.investments }} />Investments
          </span>
        </div>
        {timeSeries.length === 0 ? (
          <p className="surface-copy">No data for the selected range.</p>
        ) : (
          <div className="chart-shell">
            <svg
              className="line-chart"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              xmlns="http://www.w3.org/2000/svg"
              onMouseLeave={() => setHoveredBar(null)}
            >
              {/* Grid lines + Y-axis labels */}
              {yTicks.map(({ value, y }) => (
                <g key={y}>
                  <line
                    stroke="rgba(17, 33, 23, 0.08)"
                    strokeDasharray="6 8"
                    x1={padLeft}
                    x2={chartWidth - padRight}
                    y1={y}
                    y2={y}
                  />
                  <text
                    dominantBaseline="middle"
                    fill="rgba(17,33,23,0.45)"
                    fontFamily="Manrope, sans-serif"
                    fontSize="10"
                    textAnchor="end"
                    x={padLeft - 6}
                    y={y}
                  >
                    {compactCurrency(value)}
                  </text>
                </g>
              ))}

              {/* Bars */}
              {timeSeries.map((point, gi) => {
                const groupX = padLeft + gi * barGroupWidth + barPad;
                const bars = [
                  { key: "income",      label: "Income",      value: Number(point.income),      color: BAR_COLORS.income },
                  { key: "expenses",    label: "Expenses",    value: Number(point.expenses),    color: BAR_COLORS.expenses },
                  { key: "investments", label: "Investments", value: Number(point.investments), color: BAR_COLORS.investments }
                ];
                const periodLabel = new Date(point.period).toLocaleDateString("en-US", { month: "short", year: "numeric" });
                return bars.map((bar, bi) => {
                  const barH = Math.max((bar.value / maxVal) * innerH, 2);
                  const bx = groupX + bi * barWidth;
                  const by = padTop + innerH - barH;
                  const isHovered = hoveredBar?.x === bx && hoveredBar?.label === bar.label + " · " + periodLabel;
                  return (
                    <rect
                      fill={bar.color}
                      height={barH}
                      key={bar.key}
                      opacity={hoveredBar && !isHovered ? 0.45 : 0.85}
                      rx="3"
                      width={Math.max(barWidth - 2, 1)}
                      x={bx}
                      y={by}
                      style={{ cursor: "pointer", transition: "opacity 0.15s" }}
                      onMouseEnter={() =>
                        setHoveredBar({
                          x: bx,
                          y: by,
                          label: bar.label + " · " + periodLabel,
                          amount: bar.value,
                          color: bar.color
                        })
                      }
                    />
                  );
                });
              })}

              {/* Tooltip */}
              {hoveredBar && (
                <SvgTooltip
                  chartWidth={chartWidth}
                  lines={[
                    hoveredBar.label,
                    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(hoveredBar.amount)
                  ]}
                  x={hoveredBar.x + barWidth / 2}
                  y={hoveredBar.y}
                />
              )}
            </svg>
            <div className="chart-axis">
              {timeSeries.map((point) => (
                <span key={point.period}>
                  {new Date(point.period).toLocaleDateString("en-US", { month: "short", year: "2-digit" })}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Horizontal category bar chart */}
      <section className="surface-card">
        <p className="section-label">Breakdown</p>
        <h3 className="surface-title">Top categories</h3>
        {categories.length === 0 ? (
          <p className="surface-copy">No data for the selected range.</p>
        ) : (
          <div className="category-bars">
            {categories.map((item) => {
              const pct = (Number(item.amount) / maxCategoryAmount) * 100;
              return (
                <div className="category-bar-row" key={`${item.type}-${item.category}`}>
                  <div className="category-bar-label">
                    <span className="category-name">{item.category}</span>
                    <span className={`transaction-badge badge-${item.type}`}>{item.type}</span>
                  </div>
                  <div className="category-bar-track" title={`${pct.toFixed(1)}%`}>
                    <div
                      className={`category-bar-fill fill-${item.type}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="category-bar-amount">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "USD",
                      maximumFractionDigits: 0
                    }).format(Number(item.amount))}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
