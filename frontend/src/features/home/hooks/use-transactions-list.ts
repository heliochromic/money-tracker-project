import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteTransaction, listTransactions, Transaction } from "@/api/transactions";

type TransactionsListState = {
  transactions: Transaction[];
  isLoading: boolean;
  isDeleting: boolean;
  onDelete: (id: number) => void;
};

export function useTransactionsList(): TransactionsListState {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["transactions"],
    queryFn: () => listTransactions(),
    retry: false
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    }
  });

  return {
    transactions: query.data ?? [],
    isLoading: query.isLoading,
    isDeleting: deleteMutation.isPending,
    onDelete: (id) => deleteMutation.mutate(id)
  };
}
