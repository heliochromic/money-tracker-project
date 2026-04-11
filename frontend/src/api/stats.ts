import { z } from "zod";

import { apiRequest } from "@/api/http";

export const summarySchema = z.object({
  total_income: z.string(),
  total_expenses: z.string(),
  total_investments: z.string(),
  net_balance: z.string()
});

export const categoryItemSchema = z.object({
  category: z.string(),
  type: z.enum(["expense", "income", "investment"]),
  amount: z.string()
});

export const timeSeriesPointSchema = z.object({
  period: z.string(),
  income: z.string(),
  expenses: z.string(),
  investments: z.string()
});

export const categoryListSchema = z.array(categoryItemSchema);
export const timeSeriesListSchema = z.array(timeSeriesPointSchema);

export type StatsSummary = z.infer<typeof summarySchema>;
export type CategoryItem = z.infer<typeof categoryItemSchema>;
export type TimeSeriesPoint = z.infer<typeof timeSeriesPointSchema>;

type DateRangeParams = {
  date_from?: string;
  date_to?: string;
};

type CategoryParams = DateRangeParams & {
  type?: "expense" | "income" | "investment";
};

type TimeSeriesParams = DateRangeParams & {
  granularity?: "day" | "week" | "month";
};

function buildQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, value);
  }
  const str = search.toString();
  return str ? `?${str}` : "";
}

export function getStatsSummary(params?: DateRangeParams) {
  return apiRequest(summarySchema, {
    method: "GET",
    path: `/stats/summary${buildQuery({ date_from: params?.date_from, date_to: params?.date_to })}`
  });
}

export function getStatsByCategory(params?: CategoryParams) {
  return apiRequest(categoryListSchema, {
    method: "GET",
    path: `/stats/by-category${buildQuery({ type: params?.type, date_from: params?.date_from, date_to: params?.date_to })}`
  });
}

export function getStatsTimeSeries(params?: TimeSeriesParams) {
  return apiRequest(timeSeriesListSchema, {
    method: "GET",
    path: `/stats/time-series${buildQuery({ granularity: params?.granularity ?? "day", date_from: params?.date_from, date_to: params?.date_to })}`
  });
}
