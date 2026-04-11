import { useState } from "react";

type TimeSeriesPoint = {
  period: string;
  income: number;
  expenses: number;
  investments: number;
};

type CategoryItem = {
  category: string;
  type: "expense" | "income" | "investment";
  amount: number;
};

type Props = {
  timeSeries: TimeSeriesPoint[];
  categories: CategoryItem[];
  granularity: "day" | "week" | "month";
  hasActivePlotSelection: boolean;
};

const BAR_COLORS = {
  income: "#7eae8b",
  expenses: "#8a2828",
  investments: "#2f3c34"
};

type HoveredBar = {
  x: number;
  y: number;
  width: number;
  label: string;
  amount: number;
};

function compactCurrency(value: number): string {
  if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  return `$${Math.round(value)}`;
}

function parseDateKey(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function addPeriod(date: Date, granularity: "day" | "week" | "month"): Date {
  const result = new Date(date);
  if (granularity === "day") {
    result.setUTCDate(result.getUTCDate() + 1);
    return result;
  }
  if (granularity === "week") {
    result.setUTCDate(result.getUTCDate() + 7);
    return result;
  }
  result.setUTCMonth(result.getUTCMonth() + 1);
  return result;
}

function formatPeriodLabel(period: string, granularity: "day" | "week" | "month"): string {
  const date = parseDateKey(period);
  if (granularity === "day") {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  if (granularity === "week") {
    return `Week of ${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  }
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function pickTickIndices(length: number, maxTicks = 6): number[] {
  if (length <= maxTicks) return Array.from({ length }, (_, index) => index);
  const step = (length - 1) / (maxTicks - 1);
  return Array.from({ length: maxTicks }, (_, index) => Math.round(index * step));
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

export function DashboardStats({ timeSeries, categories, granularity, hasActivePlotSelection }: Props) {
  const [hoveredBar, setHoveredBar] = useState<HoveredBar | null>(null);

  const chartWidth = 720;
  const chartHeight = 240;
  const padLeft = 56;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 28;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const allValues = timeSeries.flatMap((p) => [p.income, p.expenses, p.investments]);
  const maxVal = Math.max(...allValues, 1);
  const periodBounds = timeSeries.map((point) => {
    const start = parseDateKey(point.period);
    const end = addPeriod(start, granularity);
    return { start, end };
  });
  const minTime = periodBounds.length ? Math.min(...periodBounds.map((bound) => bound.start.getTime())) : 0;
  const maxTime = periodBounds.length ? Math.max(...periodBounds.map((bound) => bound.end.getTime())) : 0;
  const totalSpan = Math.max(maxTime - minTime, 24 * 60 * 60 * 1000);
  const xForTime = (time: number) =>
    timeSeries.length <= 1 ? padLeft + innerW / 2 : padLeft + ((time - minTime) / totalSpan) * innerW;
  const groupCenters = periodBounds.map((bound) => xForTime((bound.start.getTime() + bound.end.getTime()) / 2));
  const minCenterGap =
    groupCenters.length > 1
      ? groupCenters.slice(1).reduce((minGap, center, index) => Math.min(minGap, center - groupCenters[index]), Number.POSITIVE_INFINITY)
      : innerW;
  const interBarGap = 4;
  const groupSlotWidth = Math.max(Math.min(minCenterGap * 0.72, 54), 24);
  const constantBarWidth = Math.max((groupSlotWidth - interBarGap * 2) / 3, 6);
  const tickIndices = pickTickIndices(timeSeries.length);

  const yTicks = [0, 1, 2, 3, 4].map((i) => ({
    value: (i / 4) * maxVal,
    y: padTop + innerH - (i / 4) * innerH
  }));

  const nonZeroCategories = categories.filter((item) => item.amount > 0);
  const maxCategoryAmount = Math.max(...nonZeroCategories.map((c) => c.amount), 1);

  return (
    <div className="stack">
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
        {!hasActivePlotSelection ? (
          <p className="surface-copy chart-empty-state">Select a type and category to see the chart.</p>
        ) : timeSeries.length === 0 ? (
          <p className="surface-copy chart-empty-state">No data for the selected filters.</p>
        ) : (
          <div className="chart-shell">
            <svg
              className="line-chart"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              xmlns="http://www.w3.org/2000/svg"
              onMouseLeave={() => setHoveredBar(null)}
            >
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

              {timeSeries.map((point, gi) => {
                const groupCenter = groupCenters[gi];
                const bars = [
                  { key: "income", label: "Income", value: point.income, color: BAR_COLORS.income },
                  { key: "expenses", label: "Expenses", value: point.expenses, color: BAR_COLORS.expenses },
                  { key: "investments", label: "Investments", value: point.investments, color: BAR_COLORS.investments }
                ].filter((bar) => bar.value > 0);
                const periodLabel = formatPeriodLabel(point.period, granularity);
                const clusterWidth = bars.length > 0 ? bars.length * constantBarWidth + (bars.length - 1) * interBarGap : 0;
                const clusterStartX = groupCenter - clusterWidth / 2;
                return bars.map((bar, bi) => {
                  const barH = (bar.value / maxVal) * innerH;
                  const bx = clusterStartX + bi * (constantBarWidth + interBarGap);
                  const by = padTop + innerH - barH;
                  const isHovered = hoveredBar?.x === bx && hoveredBar?.label === `${bar.label} · ${periodLabel}`;
                  return (
                    <rect
                      fill={bar.color}
                      height={barH}
                      key={`${point.period}-${bar.key}`}
                      opacity={hoveredBar && !isHovered ? 0.45 : 0.85}
                      rx="3"
                      width={constantBarWidth}
                      x={bx}
                      y={by}
                      style={{ cursor: "pointer", transition: "opacity 0.15s" }}
                      onMouseEnter={() =>
                        setHoveredBar({
                          x: bx,
                          y: by,
                          width: constantBarWidth,
                          label: `${bar.label} · ${periodLabel}`,
                          amount: bar.value
                        })
                      }
                    />
                  );
                });
              })}

              {hoveredBar ? (
                <SvgTooltip
                  chartWidth={chartWidth}
                  lines={[
                    hoveredBar.label,
                    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(hoveredBar.amount)
                  ]}
                  x={hoveredBar.x + hoveredBar.width / 2}
                  y={hoveredBar.y}
                />
              ) : null}

              {tickIndices.map((index) => {
                const point = timeSeries[index];
                const bounds = periodBounds[index];
                const x = (xForTime(bounds.start.getTime()) + xForTime(bounds.end.getTime())) / 2;
                return (
                  <text
                    key={point.period}
                    fill="rgba(17,33,23,0.55)"
                    fontFamily="Manrope, sans-serif"
                    fontSize="10"
                    textAnchor="middle"
                    x={x}
                    y={chartHeight - 4}
                  >
                    {granularity === "month"
                      ? new Date(point.period).toLocaleDateString("en-US", { month: "short", year: "2-digit" })
                      : new Date(point.period).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </text>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      <section className="surface-card">
        <p className="section-label">Breakdown</p>
        <h3 className="surface-title">Top categories</h3>
        {!hasActivePlotSelection ? (
          <p className="surface-copy chart-empty-state">Select a type and category to see the chart.</p>
        ) : nonZeroCategories.length === 0 ? (
          <p className="surface-copy chart-empty-state">No data for the selected filters.</p>
        ) : (
          <div className="category-bars">
            {nonZeroCategories.map((item) => {
              const pct = (item.amount / maxCategoryAmount) * 100;
              return (
                <div className="category-bar-row" key={`${item.type}-${item.category}`}>
                  <div className="category-bar-label">
                    <span className="category-name">{item.category}</span>
                    <span className={`transaction-badge badge-${item.type}`}>{item.type}</span>
                  </div>
                  <div className="category-bar-track" title={`${pct.toFixed(1)}%`}>
                    <div className={`category-bar-fill fill-${item.type}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="category-bar-amount">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "USD",
                      maximumFractionDigits: 0
                    }).format(item.amount)}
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
