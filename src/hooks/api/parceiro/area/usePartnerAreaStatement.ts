import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { errorMessage } from "@/helpers/api-error";
import { openBlobInNewTab } from "@/helpers/files";
import { partnerAreaStatementService } from "@/services/api/parceiro/partner-statement.service";

/** The partner's account on one contract (months and payouts). */
export function usePartnerAreaAccount(contractId: string) {
  return useQuery({
    queryKey: queryKeys.partnerArea.account(contractId),
    queryFn: () => partnerAreaStatementService.account(contractId),
    enabled: Boolean(contractId),
  });
}

/** One month's statement, as the partner sees it. */
export function usePartnerAreaStatement(
  contractId: string,
  month: string | null,
) {
  const query = useQuery({
    queryKey: queryKeys.partnerArea.statement(contractId, month),
    queryFn: () => partnerAreaStatementService.statement(contractId, month),
    enabled: Boolean(contractId),
    placeholderData: keepPreviousData,
  });
  return { ...query, isRefreshing: query.isFetching && !query.isPending };
}

export function usePartnerAreaStatementPdf(contractId: string) {
  return useMutation({
    mutationFn: (month: string) =>
      openBlobInNewTab(() =>
        partnerAreaStatementService.statementPdf(contractId, month),
      ),
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** Opens a receipt of a payout (`paymentId`) or of an expense (`expenseId`). */
export function usePartnerAreaReceipt(contractId: string) {
  return useMutation({
    mutationFn: ({
      paymentId,
      expenseId,
      documentId,
    }: {
      paymentId?: string;
      expenseId?: string;
      documentId: string;
    }) =>
      openBlobInNewTab(() =>
        partnerAreaStatementService.receipt(
          contractId,
          expenseId ?? paymentId ?? "",
          documentId,
          expenseId ? "expenses" : "payouts",
        ),
      ),
    onError: (error) => toast.error(errorMessage(error)),
  });
}
