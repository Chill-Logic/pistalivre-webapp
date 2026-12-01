import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert } from "@/components/atoms/alert";
import { Box } from "@/components/atoms/box";
import { BackLink } from "@/components/molecules/back-link";
import { PageHeader } from "@/components/molecules/page-header";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import {
  MaintenanceForm,
  MaintenanceFormSkeleton,
} from "@/components/organisms/maintenance-form";
import { QueryError } from "@/components/organisms/query-error";
import { ROUTES, routeTo } from "@/constants/routes";
import { vehicleName } from "@/helpers/vehicle";
import { useMaintenanceRequest } from "@/hooks/api/gestao/maintenance-requests/useMaintenanceRequests";
import { useRental } from "@/hooks/api/gestao/rentals/useRental";
import { useVehicle } from "@/hooks/api/gestao/vehicles/useVehicle";
import { formatPlate } from "@/utils/plate";

/**
 * New maintenance. `?locacao=` registers it on a rental (its vehicle comes
 * fixed), `?veiculo=` on a vehicle; without either, the vehicle is picked.
 * `?pedido=` ("Virou manutenção"): vehicle, rental, description, services
 * and km come from the request, which is closed on save.
 */
export function MaintenanceNewPage() {
  const [params] = useSearchParams();
  const requestId = params.get("pedido") ?? "";
  const request = useMaintenanceRequest(requestId);
  if (!requestId) return <MaintenanceNewForm />;
  if (request.isPending) {
    return (
      <Box className="space-y-4">
        <PageHeader title="Registrar manutenção" />
        <SkeletonRegion label="Carregando o pedido…">
          <MaintenanceFormSkeleton />
        </SkeletonRegion>
      </Box>
    );
  }
  if (request.isError) {
    return <QueryError error={request.error} onRetry={() => request.refetch()} />;
  }
  const r = request.data;
  return (
    <MaintenanceNewForm
      fromRequest={{
        id: r.id,
        description: r.description,
        services: r.services,
        mileage: r.mileage,
        vehicleId: r.vehicle.id,
        rentalId: r.rental?.id ?? "",
      }}
    />
  );
}

type FromRequest = {
  id: string;
  description: string;
  services: string[];
  mileage: number;
  vehicleId: string;
  rentalId: string;
};

function MaintenanceNewForm({ fromRequest }: { fromRequest?: FromRequest }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rentalId = fromRequest ? fromRequest.rentalId : (params.get("locacao") ?? "");
  const rental = useRental(rentalId);
  const vehicleId = fromRequest
    ? fromRequest.vehicleId
    : rentalId
      ? (rental.data?.vehicle.id ?? "")
      : (params.get("veiculo") ?? "");
  const vehicle = useVehicle(rentalId ? "" : vehicleId);

  const backTo = rentalId
    ? routeTo.rental(rentalId)
    : vehicleId
      ? routeTo.vehicle(vehicleId)
      : ROUTES.maintenances;
  const backLabel = rentalId
    ? "Locação"
    : vehicleId
      ? "Veículo"
      : "Manutenções";

  const source = rentalId ? rental : vehicleId ? vehicle : null;
  const fixedVehicle = rentalId ? rental.data?.vehicle : vehicle.data;
  const waiting = source?.isPending ?? false;

  return (
    <Box className="space-y-4">
      <BackLink to={backTo} label={backLabel} />
      <PageHeader title="Registrar manutenção" />
      {fromRequest && (
        <Alert variant="info">
          Resolve o pedido “{fromRequest.description}”. O km e a foto do painel do pedido vão
          junto, e ele fica como resolvido.
        </Alert>
      )}
      {waiting && (
        <SkeletonRegion label="Carregando…">
          <MaintenanceFormSkeleton />
        </SkeletonRegion>
      )}
      {source?.isError && (
        <QueryError error={source.error} onRetry={() => source.refetch()} />
      )}
      {!waiting && !source?.isError && (
        <MaintenanceForm
          context={
            fixedVehicle
              ? {
                  vehicleId: fixedVehicle.id,
                  vehicleLabel: `${formatPlate(fixedVehicle.plate)} · ${vehicleName(fixedVehicle)}`,
                  rentalId: rentalId || undefined,
                  rentalCode: rental.data?.code,
                  request: fromRequest,
                }
              : undefined
          }
          cancelTo={backTo}
          onSaved={(saved) =>
            navigate(routeTo.maintenance(saved.id), { replace: true })
          }
        />
      )}
    </Box>
  );
}
