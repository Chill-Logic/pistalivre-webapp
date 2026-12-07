import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { errorMessage } from "@/helpers/api-error";
import { crmService } from "@/services/api/gestao/crm.service";
import { pluralize } from "@/utils/text";

/** "Descartar" in bulk (invalid/duplicate): out of the funnel, nothing deleted. */
export function useDiscardLeads() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: crmService.discardLeads,
    onSuccess: ({ discarded, skipped }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.crm.all });
      toast.success(
        [
          pluralize(discarded, "lead descartado", "leads descartados"),
          skipped > 0 &&
            `${pluralize(skipped, "já estava", "já estavam")} ganho ou perdido`,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
