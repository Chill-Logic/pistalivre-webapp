import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import {
  sendWhatsAppNotice,
  toastWhatsAppNotice,
} from "@/helpers/whatsapp-notice";
import { reimbursementsService } from "@/services/api/gestao/reimbursements.service";
import type {
  MarkReimbursementPaidInput,
  ReimbursementApprovalLink,
} from "@/types/staff-reimbursement";

type ApproveVariables = {
  link: ReimbursementApprovalLink;
  /** "Já paguei por fora": records the payment right after approving. */
  paid: MarkReimbursementPaidInput | null;
  /** The open maintenance request the customer paid for: closes with the approval. */
  maintenanceRequestId?: string;
  /** "Avisar no WhatsApp", when it ends paid. */
  notify?: boolean;
};

/**
 * Approves (with the maintenance it pays, or "not a maintenance") and, when
 * the pix was already sent by hand, records the payment in the SAME call — the
 * server writes both at once, so it never ends approved without the payment.
 */
export function useApproveReimbursement(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ link, paid, maintenanceRequestId, notify }: ApproveVariables) => {
      const result = await reimbursementsService.approve(id, link, maintenanceRequestId, paid);
      const notice = await sendWhatsAppNotice(
        Boolean(notify) && result.status === "PAID",
        () => reimbursementsService.notify(id),
      );
      return { result, notice };
    },
    onSuccess: ({ result, notice }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reimbursements.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenances.all });
      toast.success(
        result.status === "PAID"
          ? "Reembolso aprovado e marcado como pago."
          : "Reembolso aprovado. Falta marcar como pago depois do pix.",
      );
      toastWhatsAppNotice(notice);
    },
  });
}
