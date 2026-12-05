import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { portalWritesService } from "@/services/api/cliente/portal-writes.service";
import type { OilChangeInput } from "@/types/portal";

/** "Registrar troca de óleo" (rule CUSTOMER_OIL): goes into his care history. */
export function useRegisterOilChange(rentalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OilChangeInput) =>
      portalWritesService.registerOilChange(rentalId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.portal.rentalSections(rentalId),
      });
      toast.success("Troca de óleo registrada.");
    },
  });
}
