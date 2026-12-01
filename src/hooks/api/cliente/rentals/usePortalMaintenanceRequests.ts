import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { portalWritesService } from "@/services/api/cliente/portal-writes.service";
import type { PortalMaintenanceRequestInput } from "@/types/maintenance-request";

/** The renter's maintenance requests on this rental (open first). */
export function usePortalMaintenanceRequests(rentalId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.portal.maintenanceRequests(rentalId),
    queryFn: () => portalWritesService.maintenanceRequests(rentalId),
    enabled: enabled && Boolean(rentalId),
  });
}

/** "Pedir manutenção": the team is told (bell + push). */
export function useRequestMaintenance(rentalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PortalMaintenanceRequestInput) =>
      portalWritesService.requestMaintenance(rentalId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.portal.maintenanceRequests(rentalId) });
      toast.success("Pedido enviado. A equipe foi avisada.");
    },
  });
}
