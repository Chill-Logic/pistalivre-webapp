import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import { maintenanceRequestsService } from "@/services/api/gestao/maintenance-requests.service";
import type { MaintenanceRequestFilters } from "@/types/maintenance-request";

/** Requests of a vehicle / rental / status (open first). `enabled` = false to wait for an id. */
export function useMaintenanceRequests(filters: MaintenanceRequestFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.maintenances.requests(filters),
    queryFn: () => maintenanceRequestsService.list(filters),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useMaintenanceRequest(id: string) {
  return useQuery({
    queryKey: queryKeys.maintenances.request(id),
    queryFn: () => maintenanceRequestsService.get(id),
    enabled: Boolean(id),
  });
}
