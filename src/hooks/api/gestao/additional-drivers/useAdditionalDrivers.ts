import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import { additionalDriversService } from "@/services/api/gestao/additional-drivers.service";
import type { AdditionalDriverInput } from "@/types/additional-driver";

export function useAdditionalDrivers(rentalId: string) {
  return useQuery({
    queryKey: queryKeys.rentals.additionalDrivers(rentalId),
    queryFn: () => additionalDriversService.list(rentalId),
    enabled: Boolean(rentalId),
  });
}

export function useAddAdditionalDriver(rentalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdditionalDriverInput) =>
      additionalDriversService.add(rentalId, input),
    onSuccess: (list) => {
      queryClient.setQueryData(
        queryKeys.rentals.additionalDrivers(rentalId),
        list,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.rentals.detail(rentalId),
      });
    },
  });
}
