import { useSearchParams } from "react-router-dom";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/atoms/card";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { TextLink } from "@/components/molecules/text-link";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { AdditionalDriverDialog } from "@/components/organisms/additional-driver-dialog";
import { QueryError } from "@/components/organisms/query-error";
import { routeTo } from "@/constants/routes";
import { useAdditionalDrivers } from "@/hooks/api/gestao/additional-drivers/useAdditionalDrivers";
import { useEmptySection } from "@/hooks/ui/useEmptySection";
import type { AdditionalDriver } from "@/types/additional-driver";
import type { RentalDetail } from "@/types/rental";
import { formatCalendarDate, formatCurrency, formatDate } from "@/utils/format";

/** Finished rentals take no new driver (same rule as the backend). */
const CLOSED = new Set(["RETURNED", "CANCELLED", "WITHDRAWN"]);
const SKELETON_ROWS = 1;

function feeLine(driver: AdditionalDriver) {
  if (driver.feeStatus === "NONE") return "Sem taxa de inclusão";
  const amount = formatCurrency(driver.feeAmount);
  if (driver.feeStatus === "APPLIED")
    return `Taxa de ${amount} cobrada${driver.feeAppliedAt ? ` em ${formatDate(driver.feeAppliedAt)}` : ""}`;
  return `Taxa de ${amount} na próxima cobrança de aluguel`;
}

function DriverRow({ driver }: { driver: AdditionalDriver }) {
  const customer = driver.customer;
  return (
    <Box className="space-y-1 py-3 first:pt-0 last:pb-0">
      <Box className="flex flex-wrap items-center justify-between gap-2">
        {customer ? (
          <TextLink to={routeTo.customer(customer.id)}>
            {customer.name}
          </TextLink>
        ) : (
          <Text weight="medium">Cliente removido</Text>
        )}
        <Box className="flex flex-wrap gap-1">
          {customer?.status === "PROSPECT" && (
            <Badge variant="outline">Pré-cadastro</Badge>
          )}
          {customer && (
            <Badge variant={customer.cnhValid ? "neutral" : "error"}>
              {customer.cnhValid
                ? `CNH até ${customer.driverLicenseValidUntil ? formatCalendarDate(customer.driverLicenseValidUntil) : "—"}`
                : "CNH vencida"}
            </Badge>
          )}
        </Box>
      </Box>
      <Text size="xs" tone="muted">
        A partir de {formatCalendarDate(driver.startsAt)} · {feeLine(driver)}
      </Text>
    </Box>
  );
}

/**
 * "Condutores adicionais": who else may drive the vehicle — each one a joint
 * debtor who signs the contract. Included here (existing customer or a new
 * person); never removed.
 */
export function RentalAdditionalDriversCard({
  rental,
}: {
  rental: RentalDetail;
}) {
  const drivers = useAdditionalDrivers(rental.id);
  const [params, setParams] = useSearchParams();
  const preselectId = params.get("condutor");
  const preselectName = params.get("nome") ?? "";
  const canAdd = !CLOSED.has(rental.status);

  const dialog = canAdd && drivers.data && (
    <AdditionalDriverDialog
      rental={{
        id: rental.id,
        startDate: rental.startDate,
        customerId: rental.customer.id,
      }}
      takenIds={[
        rental.customer.id,
        ...drivers.data.flatMap((d) => (d.customer ? [d.customer.id] : [])),
      ]}
      preselect={preselectId ? { id: preselectId, name: preselectName } : null}
      onPreselectUsed={() => {
        const next = new URLSearchParams(params);
        next.delete("condutor");
        next.delete("nome");
        setParams(next, { replace: true });
      }}
    />
  );

  const { grouped, anchorRef } = useEmptySection({
    empty: Boolean(drivers.data && drivers.data.length === 0),
    title: "Condutores adicionais",
    description: "Só o locatário conduz o veículo.",
    actions: dialog,
  });
  if (grouped) return <Box ref={anchorRef} hidden />;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">Condutores adicionais</CardTitle>
        {dialog}
      </CardHeader>
      <CardContent>
        {drivers.isPending && (
          <SkeletonRegion label="Carregando condutores…">
            <DriverRowsSkeleton />
          </SkeletonRegion>
        )}
        {drivers.isError && (
          <QueryError error={drivers.error} onRetry={() => drivers.refetch()} />
        )}
        {drivers.data && drivers.data.length === 0 && (
          <Text tone="muted">Só o locatário conduz o veículo.</Text>
        )}
        {drivers.data && drivers.data.length > 0 && (
          <Box className="divide-y">
            {drivers.data.map((driver) => (
              <DriverRow key={driver.id} driver={driver} />
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

function DriverRowsSkeleton() {
  return (
    <Box className="divide-y">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Box key={index} className="space-y-2 py-3 first:pt-0 last:pb-0">
          <Box className="flex items-center justify-between gap-2">
            <Skeleton shape="text" className="w-40" />
            <Skeleton className="h-5 w-24" />
          </Box>
          <Skeleton shape="text" className="w-64 text-xs" />
        </Box>
      ))}
    </Box>
  );
}

export function RentalAdditionalDriversCardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <Skeleton shape="text" className="w-44 text-base" />
        <Skeleton className="h-9 w-32" />
      </CardHeader>
      <CardContent>
        <DriverRowsSkeleton />
      </CardContent>
    </Card>
  );
}
