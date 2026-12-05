import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { errorMessage } from "@/helpers/api-error";
import { rentalsService } from "@/services/api/gestao/rentals.service";
import type { MaintenanceRule, RentalDetail } from "@/types/rental";

/** The rental's care history (oil changes, revisions, requests). */
export function useCareHistory(rentalId: string) {
  return useQuery({
    queryKey: queryKeys.rentals.careHistory(rentalId),
    queryFn: () => rentalsService.careHistory(rentalId),
    enabled: Boolean(rentalId),
  });
}

/** "Regra de manutenção": changes what the renter's portal shows from now on. */
export function useSetMaintenanceRule(rentalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rule: MaintenanceRule) => rentalsService.setMaintenanceRule(rentalId, rule),
    onSuccess: (rental) => {
      queryClient.setQueryData<RentalDetail>(queryKeys.rentals.detail(rentalId), (previous) =>
        previous ? { ...previous, maintenanceRule: rental.maintenanceRule } : previous,
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.rentals.careHistory(rentalId) });
      toast.success(
        rental.maintenanceRule === "CUSTOMER_OIL"
          ? "Regra trocada: o cliente cuida do óleo"
          : "Regra trocada: a empresa arca com a manutenção",
      );
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
