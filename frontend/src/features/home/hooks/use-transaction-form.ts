import { ChangeEvent, FormEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/api/http";
import { createTransaction } from "@/api/transactions";

const TRANSACTION_TYPES = ["expense", "income", "investment"] as const;
type TransactionType = (typeof TRANSACTION_TYPES)[number];

const categoriesByType: Record<TransactionType, string[]> = {
  expense: ["Food", "Transport", "Housing", "Health", "Shopping", "Other"],
  income: ["Salary", "Freelance", "Dividends", "Gift", "Other"],
  investment: ["Stocks", "Crypto", "Real Estate", "Bonds", "Other"]
};

type TransactionFormState = {
  type: TransactionType;
  category: string;
  name: string;
  amount: string;
  date: string;
  errorMessage: string | null;
  isPending: boolean;
  categories: string[];
  onTypeChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  onCategoryChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  onNameChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onAmountChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onDateChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function useTransactionForm(): TransactionFormState {
  const queryClient = useQueryClient();
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState(categoriesByType.expense[0]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      createTransaction({
        type,
        category,
        name,
        amount,
        timestamp: date ? `${date}T00:00:00` : null
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      setName("");
      setAmount("");
      setErrorMessage(null);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Failed to save transaction");
    }
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    mutation.mutate();
  };

  return {
    type,
    category,
    name,
    amount,
    date,
    errorMessage,
    isPending: mutation.isPending,
    categories: categoriesByType[type],
    onTypeChange: (e) => {
      const next = e.target.value as TransactionType;
      setType(next);
      setCategory(categoriesByType[next][0]);
    },
    onCategoryChange: (e) => setCategory(e.target.value),
    onNameChange: (e) => setName(e.target.value),
    onAmountChange: (e) => setAmount(e.target.value),
    onDateChange: (e) => setDate(e.target.value),
    onSubmit
  };
}
