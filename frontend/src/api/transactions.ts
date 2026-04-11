import { z } from "zod";

import { apiRequest, apiRequestVoid } from "@/api/http";

export const transactionSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  type: z.enum(["expense", "income", "investment"]),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  amount: z.string(),
  notes: z.string().nullable(),
  timestamp: z.string(),
  updated_at: z.string()
});

export const transactionListSchema = z.array(transactionSchema);

export type Transaction = z.infer<typeof transactionSchema>;

type CreateTransactionPayload = {
  type: "expense" | "income" | "investment";
  name: string;
  category: string;
  amount: string;
  description?: string;
  notes?: string | null;
  timestamp?: string | null;
};

type ListTransactionsFilters = {
  type?: "expense" | "income" | "investment";
  category?: string;
  date_from?: string;
  date_to?: string;
};

export function createTransaction(payload: CreateTransactionPayload) {
  return apiRequest(transactionSchema, {
    method: "POST",
    path: "/transactions",
    body: JSON.stringify(payload)
  });
}

export function listTransactions(filters?: ListTransactionsFilters) {
  const params = new URLSearchParams();
  if (filters?.type) params.set("type", filters.type);
  if (filters?.category) params.set("category", filters.category);
  if (filters?.date_from) params.set("date_from", filters.date_from);
  if (filters?.date_to) params.set("date_to", filters.date_to);
  const query = params.toString();
  return apiRequest(transactionListSchema, {
    method: "GET",
    path: `/transactions${query ? `?${query}` : ""}`
  });
}

export function deleteTransaction(id: number) {
  return apiRequestVoid({
    method: "DELETE",
    path: `/transactions/${id}`
  });
}
