import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { errorMessage } from "@/helpers/api-error";
import {
  attachmentFailureMessage,
  saveWithAttachments,
} from "@/helpers/attachments";
import { openBlobInNewTab } from "@/helpers/files";
import {
  sendWhatsAppNotice,
  toastWhatsAppNotice,
} from "@/helpers/whatsapp-notice";
import { partnerViewAsUrl } from "@/helpers/partner-view-as";
import { documentsService } from "@/services/api/gestao/documents.service";
import { partnerStatementService } from "@/services/api/gestao/partner-statement.service";
import type {
  PartnerExpenseInput,
  PartnerPayoutInput,
  PartnerSavingsInput,
} from "@/types/partner-statement";

/** The account: every month (open, paid) and the payouts recorded. */
export function usePartnerAccount(contractId: string) {
  const query = useQuery({
    queryKey: queryKeys.partners.contractAccount(contractId),
    queryFn: () => partnerStatementService.account(contractId),
    enabled: Boolean(contractId),
  });
  return { ...query, isRefreshing: query.isFetching && !query.isPending };
}

/** One month's statement (null = the server's default month). */
export function usePartnerStatement(contractId: string, month: string | null) {
  const query = useQuery({
    queryKey: queryKeys.partners.contractStatement(contractId, month),
    queryFn: () => partnerStatementService.statement(contractId, month),
    enabled: Boolean(contractId),
    placeholderData: keepPreviousData,
  });
  return { ...query, isRefreshing: query.isFetching && !query.isPending };
}

/** Opens the month's statement PDF in a new tab. */
export function usePartnerStatementPdf(contractId: string) {
  return useMutation({
    mutationFn: (month: string) =>
      openBlobInNewTab(() =>
        partnerStatementService.statementPdf(contractId, month),
      ),
    onError: (error) => toast.error(errorMessage(error)),
  });
}

function useRefreshStatement(contractId: string) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.partners.contractAccount(contractId),
    });
    queryClient.invalidateQueries({
      queryKey: [...queryKeys.partners.all, "contract-statement", contractId],
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.partners.contractExpenses(contractId),
    });
    // A payout or an expense changes what is left to set apart.
    queryClient.invalidateQueries({
      queryKey: queryKeys.partners.contractSavings(contractId),
    });
  };
}

/**
 * Records a payout paid outside the system, then sends the receipts one by
 * one (they belong to the payment). A receipt that fails keeps the payment.
 * With `notify`, the partner then gets it on WhatsApp (value, receipts and the
 * statement PDF); a failure there keeps the payment too.
 */
export function useRegisterPartnerPayout(contractId: string) {
  const refresh = useRefreshStatement(contractId);
  return useMutation({
    mutationFn: async ({
      input,
      receipts,
      notify,
    }: {
      input: PartnerPayoutInput;
      receipts: File[];
      notify: boolean;
    }) => {
      const saved = await saveWithAttachments({
        save: () => partnerStatementService.registerPayout(contractId, input),
        files: receipts,
        upload: (payout, file) =>
          documentsService.upload(
            { type: "PARTNER_PAYOUT_PAYMENT", id: payout.id },
            file,
          ),
      });
      const notice = await sendWhatsAppNotice(notify, () =>
        partnerStatementService.notifyPayout(contractId, saved.record.id),
      );
      return { ...saved, notice };
    },
    onSuccess: ({ failed, notice }) => {
      refresh();
      if (failed.length > 0) {
        toast.warning(
          attachmentFailureMessage(
            "Repasse registrado",
            failed,
            "Anexe de novo no pagamento, embaixo do extrato.",
          ),
        );
      } else toast.success("Repasse registrado");
      toastWhatsAppNotice(notice);
    },
  });
}

/** "Avisar no WhatsApp" on a payout already recorded (value, receipts, statement PDF). */
export function useNotifyPartnerPayout(contractId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) =>
      partnerStatementService.notifyPayout(contractId, paymentId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.partners.contractAccount(contractId),
      });
      toast.success("Avisado no WhatsApp");
    },
    onError: (error) =>
      toast.error(`Não avisou no WhatsApp: ${errorMessage(error)}`),
  });
}

/** Deletes a payout recorded by mistake (the months it closed reopen). */
export function useDeletePartnerPayout(contractId: string) {
  const refresh = useRefreshStatement(contractId);
  return useMutation({
    mutationFn: (paymentId: string) =>
      partnerStatementService.deletePayout(contractId, paymentId),
    onSuccess: () => {
      refresh();
      toast.success("Repasse excluído");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** The partner's expenses the company paid (IPVA, fines…). */
export function usePartnerExpenses(contractId: string) {
  return useQuery({
    queryKey: queryKeys.partners.contractExpenses(contractId),
    queryFn: () => partnerStatementService.expenses(contractId),
    enabled: Boolean(contractId),
  });
}

/**
 * Creates (no `expenseId`) or edits an expense, then sends the new receipts
 * one by one. A receipt that fails keeps the expense.
 */
export function useSavePartnerExpense(contractId: string) {
  const refresh = useRefreshStatement(contractId);
  return useMutation({
    mutationFn: ({
      expenseId,
      input,
      receipts,
    }: {
      expenseId: string | null;
      input: PartnerExpenseInput;
      receipts: File[];
    }) =>
      saveWithAttachments({
        save: () =>
          expenseId
            ? partnerStatementService.updateExpense(contractId, expenseId, input)
            : partnerStatementService.createExpense(contractId, input),
        files: receipts,
        upload: (saved, file) =>
          documentsService.upload({ type: "PARTNER_EXPENSE", id: saved.id }, file),
      }),
    onSuccess: ({ failed }, { expenseId }) => {
      refresh();
      const done = expenseId ? "Despesa salva" : "Despesa lançada";
      if (failed.length > 0) {
        toast.warning(
          attachmentFailureMessage(done, failed, "Anexe de novo na despesa."),
        );
      } else toast.success(done);
    },
  });
}

export function useDeletePartnerExpense(contractId: string) {
  const refresh = useRefreshStatement(contractId);
  return useMutation({
    mutationFn: (expenseId: string) =>
      partnerStatementService.deleteExpense(contractId, expenseId),
    onSuccess: () => {
      refresh();
      toast.success("Despesa excluída");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/**
 * "Ver como o parceiro" (admin): asks for a read-only partner token and opens
 * the partner area with it in a new tab (opened before the request, so the
 * browser doesn't block it as a pop-up).
 */
export function useViewAsPartner() {
  return useMutation({
    mutationFn: async (partnerId: string) => {
      const tab = window.open("", "_blank");
      try {
        const { token } = await partnerStatementService.viewAs(partnerId);
        const url = partnerViewAsUrl(token);
        if (tab) tab.location.href = url;
        else window.location.href = url;
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** "Caixinha do parceiro": what is his, set apart and still to set apart. */
export function usePartnerSavings(contractId: string) {
  return useQuery({
    queryKey: queryKeys.partners.contractSavings(contractId),
    queryFn: () => partnerStatementService.savings(contractId),
    enabled: Boolean(contractId),
  });
}

/** Records money set apart outside the system (the box comes back updated). */
export function useCreatePartnerSaving(contractId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PartnerSavingsInput) =>
      partnerStatementService.createSaving(contractId, input),
    onSuccess: (savings) => {
      queryClient.setQueryData(queryKeys.partners.contractSavings(contractId), savings);
      toast.success("Separação registrada");
    },
  });
}

/** Deletes a separation launched by mistake. */
export function useDeletePartnerSaving(contractId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entryId: string) =>
      partnerStatementService.deleteSaving(contractId, entryId),
    onSuccess: (savings) => {
      queryClient.setQueryData(queryKeys.partners.contractSavings(contractId), savings);
      toast.success("Separação excluída");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
