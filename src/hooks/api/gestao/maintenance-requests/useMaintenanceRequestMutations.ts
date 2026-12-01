import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { maintenanceRequestsService } from "@/services/api/gestao/maintenance-requests.service";
import type { MaintenanceRequestInput } from "@/types/maintenance-request";

/** Requests live under the maintenances' key: a link changes both. */
function useRefresh() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.maintenances.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
  };
}

export function useCreateMaintenanceRequest() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: MaintenanceRequestInput) => maintenanceRequestsService.create(input),
    onSuccess: () => {
      refresh();
      toast.success("Pedido de manutenção registrado");
    },
  });
}

export function useLinkRequestMaintenance(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (maintenanceId: string) => maintenanceRequestsService.linkMaintenance(id, maintenanceId),
    onSuccess: (data) => {
      refresh();
      toast.success(
        data.copiedFiles > 0
          ? "Pedido ligado à manutenção, com o km e a foto do painel"
          : "Pedido ligado à manutenção",
      );
    },
  });
}

export function useDismissMaintenanceRequest(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (note: string) => maintenanceRequestsService.dismiss(id, note),
    onSuccess: () => {
      refresh();
      toast.success("Pedido dispensado");
    },
  });
}

export function useReopenMaintenanceRequest(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: () => maintenanceRequestsService.reopen(id),
    onSuccess: () => {
      refresh();
      toast.success("Pedido reaberto");
    },
  });
}

export function useDeleteMaintenanceRequest(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: () => maintenanceRequestsService.remove(id),
    onSuccess: () => {
      refresh();
      toast.success("Pedido excluído");
    },
  });
}
