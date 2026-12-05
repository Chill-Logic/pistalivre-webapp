import { ClipboardList, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/atoms/button";
import { Card, CardContent, CardHeader } from "@/components/atoms/card";
import { Col, Row } from "@/components/atoms/grid";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import {
  MaintenanceCard,
  MaintenanceCardSkeleton,
} from "@/components/molecules/maintenance-card";
import { CollapsibleCard } from "@/components/molecules/collapsible-card";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { MaintenanceRequestDialog } from "@/components/organisms/maintenance-request-dialog";
import { MaintenanceRequestsSection } from "@/components/organisms/maintenance-requests-section";
import { QueryError } from "@/components/organisms/query-error";
import { STAFF_REQUEST_KIND_HELP } from "@/constants/maintenance-request";
import { routeTo } from "@/constants/routes";
import { MAX_PAGE_SIZE } from "@/constants/pagination";
import { useCreateMaintenanceRequest } from "@/hooks/api/gestao/maintenance-requests/useMaintenanceRequestMutations";
import { useMaintenanceRequests } from "@/hooks/api/gestao/maintenance-requests/useMaintenanceRequests";
import { useMaintenances } from "@/hooks/api/gestao/maintenances/useMaintenances";
import { pluralize } from "@/utils/text";

type RelatedMaintenancesProps = {
  vehicleId?: string;
  rentalId?: string;
  /** The vehicle a new request goes to (on a rental: its vehicle). */
  requestVehicleId?: string;
};

/**
 * Manutenções of one vehicle or rental, newest first, loading on their own —
 * with the maintenance requests ("pedidos") on top: the open ones flagged.
 */
export function RelatedMaintenances({
  vehicleId,
  rentalId,
  requestVehicleId = vehicleId,
}: RelatedMaintenancesProps) {
  const requests = useMaintenanceRequests(rentalId ? { rentalId } : { vehicleId });
  const createRequest = useCreateMaintenanceRequest();
  const requestItems = requests.data?.items ?? [];
  const query = useMaintenances({
    page: 1,
    pageSize: MAX_PAGE_SIZE,
    q: "",
    type: "",
    vehicleId,
    rentalId,
  });
  const items = query.data?.items ?? [];

  return (
    <CollapsibleCard
      title="Manutenções"
      count={
        query.data && requests.data
          ? query.data.total + requestItems.length
          : undefined
      }
      storageKey={`${rentalId ? "rental" : "vehicle"}-maintenances`}
      contentClassName="space-y-3"
      actions={
        <>
          {requestVehicleId && (
            <MaintenanceRequestDialog
              title="Registrar pedido de manutenção"
              description="O que o veículo precisa e ainda não foi feito. A locação ativa (o cliente) entra sozinha."
              isPending={createRequest.isPending}
              kindHelp={STAFF_REQUEST_KIND_HELP}
              onSubmit={(values) =>
                createRequest.mutateAsync({ ...values, vehicleId: requestVehicleId })
              }
              trigger={
                <Button variant="outline" size="sm">
                  <ClipboardList />
                  Pedido
                </Button>
              }
            />
          )}
          <Button asChild variant="outline" size="sm">
            <Link to={routeTo.newMaintenance({ vehicleId, rentalId })}>
              <Plus />
              Registrar
            </Link>
          </Button>
        </>
      }
    >
      {requests.isError && (
        <QueryError error={requests.error} onRetry={() => requests.refetch()} />
      )}
      <MaintenanceRequestsSection requests={requestItems} />
      {query.isPending && (
        <SkeletonRegion label="Carregando manutenções…">
          <RelatedMaintenancesGrid />
        </SkeletonRegion>
      )}
      {query.isError && (
        <QueryError error={query.error} onRetry={() => query.refetch()} />
      )}
      {query.data && items.length === 0 && (
        <Text tone="muted">Nenhuma manutenção registrada.</Text>
      )}
      {items.length > 0 && requestItems.length > 0 && (
        <Text size="sm" weight="semibold" className="pt-2">
          Manutenções feitas
        </Text>
      )}
      {items.length > 0 && (
        <Row as="ul" className="gap-y-4">
          {items.map((maintenance) => (
            <Col as="li" key={maintenance.id} md={6}>
              <MaintenanceCard maintenance={maintenance} />
            </Col>
          ))}
        </Row>
      )}
      {query.data && query.data.total > items.length && (
        <Text size="xs" tone="muted">
          Mostrando {items.length} de{" "}
          {pluralize(query.data.total, "registro", "registros")}.
        </Text>
      )}
    </CollapsibleCard>
  );
}

function RelatedMaintenancesGrid() {
  return (
    <Row className="gap-y-4">
      <Col md={6}>
        <MaintenanceCardSkeleton />
      </Col>
      <Col md={6} className="hidden md:block">
        <MaintenanceCardSkeleton />
      </Col>
    </Row>
  );
}

export function RelatedMaintenancesSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton shape="text" className="w-28 text-base" />
      </CardHeader>
      <CardContent>
        <RelatedMaintenancesGrid />
      </CardContent>
    </Card>
  );
}
