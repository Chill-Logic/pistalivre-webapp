import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { errorMessage } from "@/helpers/api-error";
import { customerSettingsService } from "@/services/api/gestao/customer-settings.service";
import type { CustomerFlags } from "@/types/customer-settings";

/**
 * "Cliente de teste" (hidden from the list) and "Fora das métricas" (out of
 * delinquency). The answer only carries the two flags, not the customer: the
 * record is refetched from the server (the switch keeps the chosen value
 * while it comes, via `variables`), and so are the lists and numbers that
 * count the customer.
 */
export function useCustomerFlags(customerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (flags: Partial<CustomerFlags>) =>
      customerSettingsService.setFlags(customerId, flags),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.finance.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.all });
      toast.success("Cliente atualizado");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
