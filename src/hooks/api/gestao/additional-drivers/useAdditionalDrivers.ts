import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { toApiError } from "@/helpers/api-error";
import { additionalDriversService } from "@/services/api/gestao/additional-drivers.service";
import type { AdditionalDriverInput } from "@/types/additional-driver";

export function useAdditionalDrivers(rentalId: string) {
  return useQuery({
    queryKey: queryKeys.rentals.additionalDrivers(rentalId),
    queryFn: () => additionalDriversService.list(rentalId),
    enabled: Boolean(rentalId),
  });
}

export function useWaiveDriverFee(rentalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (driverId: string) =>
      additionalDriversService.waiveFee(rentalId, driverId),
    onSuccess: (list) => {
      queryClient.setQueryData(
        queryKeys.rentals.additionalDrivers(rentalId),
        list,
      );
      toast.success("Taxa dispensada");
    },
    onError: (failure) => toast.error(toApiError(failure).message),
  });
}

export function useAddAdditionalDriver(rentalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdditionalDriverInput) =>
      additionalDriversService.add(rentalId, input),
    onSuccess: ({ list, warning }) => {
      queryClient.setQueryData(
        queryKeys.rentals.additionalDrivers(rentalId),
        list,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.rentals.detail(rentalId),
      });
      if (warning) toast.warning(warning, { duration: 15000 });
    },
  });
}
