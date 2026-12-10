import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { attachmentFailureMessage, saveWithAttachments } from "@/helpers/attachments";
import { portalWritesService } from "@/services/api/cliente/portal-writes.service";
import type { ReimbursementRequestInput } from "@/types/portal";

type Variables = ReimbursementRequestInput & { receipts: File[] };

/**
 * Creates the request, sends the receipts one by one, then says "envio
 * concluído" — only then the team is told, with every receipt counted. A
 * receipt that fails does not undo the request: the toast says so.
 */
export function useRequestReimbursement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ receipts, ...input }: Variables) =>
      saveWithAttachments({
        save: () => portalWritesService.requestReimbursement(input),
        files: receipts,
        upload: (created, file) =>
          portalWritesService.attachReimbursementReceipt(created.id, file),
        submit: (created) =>
          portalWritesService.submitReimbursement(created.id),
      }),
    onSuccess: ({ failed }) => {
      // Home list, rental sections and the maintenance badge all change.
      queryClient.invalidateQueries({ queryKey: queryKeys.portal.all });
      if (failed.length > 0) {
        toast.warning(
          attachmentFailureMessage(
            "Pedido enviado",
            failed,
            "A locadora pode pedir de novo.",
          ),
        );
      } else {
        toast.success("Pedido de reembolso enviado. A locadora vai analisar.");
      }
    },
  });
}
