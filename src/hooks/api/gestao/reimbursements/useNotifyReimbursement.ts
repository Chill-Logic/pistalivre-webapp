import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { errorMessage } from "@/helpers/api-error";
import { reimbursementsService } from "@/services/api/gestao/reimbursements.service";

/** "Avisar no WhatsApp": tells the customer the refund was paid (value + receipts). */
export function useNotifyReimbursement(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => reimbursementsService.notify(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reimbursements.all });
      toast.success("Avisado no WhatsApp");
    },
    onError: (error) =>
      toast.error(`Não avisou no WhatsApp: ${errorMessage(error)}`),
  });
}
