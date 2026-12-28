import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { saveWithAttachments } from "@/helpers/attachments";
import { portalWritesService } from "@/services/api/cliente/portal-writes.service";
import type { ReimbursementRequestInput } from "@/types/portal";

/**
 * Creates the request with its photo and proofs (all in one call: without them
 * it does not exist), then says "envio concluído" — only then the team is told.
 */
export function useRequestReimbursement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReimbursementRequestInput) =>
      saveWithAttachments({
        save: () => portalWritesService.requestReimbursement(input),
        files: [],
        upload: () => Promise.resolve(),
        submit: (created) => portalWritesService.submitReimbursement(created.id),
      }),
    onSuccess: () => {
      // Home list, rental sections and the maintenance badge all change.
      queryClient.invalidateQueries({ queryKey: queryKeys.portal.all });
      toast.success("Pedido de reembolso enviado. A locadora vai analisar.");
    },
  });
}
