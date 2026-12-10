import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { attachmentFailureMessage, saveWithAttachments } from "@/helpers/attachments";
import { crmService } from "@/services/api/gestao/crm.service";
import type { LeadActivityInput } from "@/types/crm";

/**
 * Logs an SDR activity, then uploads its attachments one per request. The
 * activity is already saved when an upload fails, so that is reported apart
 * (`failedFiles`) instead of failing the whole thing — retrying would log the
 * activity twice.
 */
export function useAddLeadActivity(leadId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LeadActivityInput & { files: File[] }) =>
      saveWithAttachments({
        save: () =>
          crmService.addActivity(leadId, { type: input.type, note: input.note }),
        files: input.files,
        upload: (activity, file) => crmService.attachToActivity(activity.id, file),
      }),
    onSuccess: ({ failed }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.crm.lead(leadId) });
      if (failed.length > 0) {
        toast.warning(
          attachmentFailureMessage(
            "Atividade registrada",
            failed,
            "Anexe de novo na atividade.",
          ),
        );
      } else {
        toast.success("Atividade registrada");
      }
    },
  });
}
