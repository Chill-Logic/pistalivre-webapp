import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { attachmentFailureMessage, saveWithAttachments } from "@/helpers/attachments";
import { debtsService } from "@/services/api/gestao/debts.service";
import { documentsService } from "@/services/api/gestao/documents.service";
import type { DebtDetail, DebtInput, DebtPaymentInput } from "@/types/debt";

/** The detail comes back on every write: it replaces the cache. */
function useStoreDebt() {
  const queryClient = useQueryClient();
  return (debt: DebtDetail) => {
    queryClient.setQueryData(queryKeys.debts.detail(debt.id), debt);
    // Every list (desktop pages and the phone's infinite one), not the detail.
    queryClient.invalidateQueries({
      queryKey: queryKeys.debts.all,
      predicate: (query) => query.queryKey[1] !== "detail",
    });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    // Installments show in the month's bills.
    queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all });
  };
}

/**
 * Records a payment, then sends the receipts one by one (they belong to the
 * payment, so they can only go after it exists). A receipt that fails does
 * not undo the payment: it says so.
 */
export function useAddDebtPayment(debtId: string) {
  const store = useStoreDebt();
  return useMutation({
    mutationFn: async ({
      input,
      key,
      receipts,
    }: {
      input: DebtPaymentInput;
      key: string;
      receipts: File[];
    }) => {
      const { record, uploaded, failed } = await saveWithAttachments({
        save: () => debtsService.addPayment(debtId, input, key),
        files: receipts,
        upload: (saved, file) =>
          documentsService.upload(
            { type: "DEBT_PAYMENT", id: saved.paymentId },
            file,
          ),
      });
      // The uploads return the documents: no second read of the debt.
      const debt = {
        ...record.debt,
        payments: record.debt.payments.map((p) =>
          p.id === record.paymentId
            ? { ...p, documents: [...p.documents, ...uploaded] }
            : p,
        ),
      };
      return { debt, failed };
    },
    onSuccess: ({ debt, failed }) => {
      store(debt);
      if (failed.length > 0) {
        toast.warning(
          attachmentFailureMessage(
            "Pagamento registrado",
            failed,
            "Anexe de novo no pagamento.",
          ),
        );
      } else {
        toast.success("Pagamento registrado");
      }
    },
  });
}

export function useDeleteDebtPayment() {
  const store = useStoreDebt();
  return useMutation({
    mutationFn: (paymentId: string) => debtsService.removePayment(paymentId),
    onSuccess: (debt) => {
      store(debt);
      toast.success("Pagamento excluído");
    },
  });
}

/**
 * Create (no id) or replace (id), then send the chosen attachments one per
 * request (they belong to the debt, so only after it exists). A file that
 * fails doesn't undo the debt: it says so. Errors stay with the form.
 */
export function useSaveDebt(id?: string) {
  const store = useStoreDebt();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      input,
      files = [],
    }: {
      input: DebtInput;
      files?: File[];
    }) => {
      const { record, uploaded, failed } = await saveWithAttachments({
        save: () =>
          id ? debtsService.update(id, input) : debtsService.create(input),
        files,
        upload: (saved, file) =>
          documentsService.upload({ type: "DEBT", id: saved.id }, file),
      });
      // The uploads return the documents: no second read of the debt.
      const debt = { ...record, documents: [...record.documents, ...uploaded] };
      return { debt, failed };
    },
    onSuccess: ({ debt, failed }) => {
      store(debt);
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      toast.success(id ? "Dívida atualizada" : "Dívida cadastrada");
      if (failed.length > 0) {
        toast.warning(
          attachmentFailureMessage(
            id ? "Dívida atualizada" : "Dívida cadastrada",
            failed,
            "Envie de novo pela página da dívida.",
          ),
        );
      }
    },
  });
}

export function useDeleteDebt(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => debtsService.remove(id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.debts.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.debts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      toast.success("Dívida excluída");
    },
  });
}
