import type { ReactNode } from "react";
import { Box } from "@/components/atoms/box";
import { Card, CardContent } from "@/components/atoms/card";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { DocumentItem } from "@/components/molecules/document-item";
import { MaintenanceRequestKindBadge } from "@/components/molecules/maintenance-request-kind-badge";
import { MaintenanceRequestStatusBadge } from "@/components/molecules/maintenance-request-status-badge";
import { ReimbursementStatusBadge } from "@/components/molecules/reimbursement-status-badge";
import { TextLink } from "@/components/molecules/text-link";
import { LABEL_MAPS } from "@/constants/label-maps";
import { ROUTES, routeTo } from "@/constants/routes";
import { useFileActions } from "@/hooks/api/comum/files/useFileActions";
import { useLabels } from "@/hooks/ui/useLabels";
import type { MaintenanceRequest } from "@/types/maintenance-request";
import { cn } from "@/utils/cn";
import {
  formatCalendarDate,
  formatCurrency,
  formatDateTime,
  formatMileage,
  formatRelativeTime,
} from "@/utils/format";
import { formatPlate } from "@/utils/plate";

type MaintenanceRequestItemProps = {
  request: MaintenanceRequest;
  /** Show the vehicle (lists across vehicles). */
  showVehicle?: boolean;
  /** Ringed: the one a notice/search pointed at (`?pedido=`). */
  highlighted?: boolean;
  /** Buttons to close it (open) or reopen it (dismissed). */
  actions?: ReactNode;
};

/**
 * A maintenance request: what is needed, the dashboard km and photo, who
 * asked and when, and — once closed — the maintenance/debt it became or
 * why it was dismissed.
 */
export function MaintenanceRequestItem({
  request,
  showVehicle = false,
  highlighted = false,
  actions,
}: MaintenanceRequestItemProps) {
  const { label } = useLabels();
  const { view, download } = useFileActions();
  const who = [
    request.requestedByName,
    label(LABEL_MAPS.maintenanceRequestOrigin, request.origin),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card
      id={`pedido-${request.id}`}
      className={cn("scroll-mt-24", highlighted && "ring-2 ring-primary")}
    >
      <CardContent className="space-y-3 p-4">
        <Box className="flex items-start justify-between gap-3">
          <Box className="min-w-0 space-y-0.5">
            {showVehicle && (
              <Text size="sm" weight="semibold">
                <TextLink to={`${routeTo.vehicle(request.vehicle.id)}?pedido=${request.id}`}>
                  {formatPlate(request.vehicle.plate)}
                </TextLink>{" "}
                <Text inline size="sm" tone="muted" weight="normal">
                  {request.vehicle.label}
                </Text>
              </Text>
            )}
            <Text size="xs" tone="muted" title={formatDateTime(request.createdAt)}>
              {formatRelativeTime(request.createdAt)} · {who}
              {request.rental && (
                <>
                  {" · "}
                  <TextLink to={routeTo.rental(request.rental.id)} className="font-normal">
                    {request.rental.code}
                  </TextLink>
                </>
              )}
              {request.customer && request.origin !== "CUSTOMER" && ` · ${request.customer.name}`}
            </Text>
          </Box>
          <Box className="flex shrink-0 flex-wrap justify-end gap-1 whitespace-nowrap">
            <MaintenanceRequestKindBadge kind={request.kind} />
            <MaintenanceRequestStatusBadge status={request.status} />
          </Box>
        </Box>

        <Text className="whitespace-pre-line break-words">{request.description}</Text>
        <Text size="sm" tone="muted" className="tabular-nums">
          Km no painel: {request.mileage !== null ? formatMileage(request.mileage) : "não informado"}
          {request.services.length > 0 &&
            ` · ${request.services.map((code) => label(LABEL_MAPS.maintenanceService, code)).join(", ")}`}
        </Text>

        {request.documents.length > 0 && (
          <Box className="space-y-2">
            {request.documents.map((document) => (
              <DocumentItem
                key={document.id}
                document={document}
                onView={() => view.mutate(document)}
                onDownload={() => download.mutate(document)}
                isViewing={view.isPending && view.variables?.id === document.id}
                isDownloading={download.isPending && download.variables?.id === document.id}
              />
            ))}
          </Box>
        )}

        {(request.maintenance || request.customerDebt) && (
          <Text size="xs" tone="muted" className="break-words">
            {request.maintenance && (
              <TextLink to={routeTo.maintenance(request.maintenance.id)} className="font-normal">
                Virou a manutenção de {formatCalendarDate(request.maintenance.performedAt)}
                {request.maintenance.cost != null && ` (${formatCurrency(request.maintenance.cost)})`}
              </TextLink>
            )}
            {request.maintenance?.paidByCustomer && " · paga pelo cliente"}
            {request.maintenance && request.customerDebt && " · "}
            {request.customerDebt &&
              `Cobrado do cliente: ${formatCurrency(request.customerDebt.amount)}`}
            {request.resolvedByName && ` · por ${request.resolvedByName}`}
          </Text>
        )}
        {request.maintenance?.paidByCustomer && (
          <Box className="flex flex-wrap items-center gap-2">
            <Text size="xs" tone="muted">
              Pago pelo cliente: ele cobra de nós.
            </Text>
            {request.maintenance.reimbursement ? (
              <>
                <TextLink
                  to={`${ROUTES.reimbursements}?pedido=${request.maintenance.reimbursement.id}`}
                  className="text-xs font-normal"
                >
                  Reembolso de {formatCurrency(request.maintenance.reimbursement.amount)}
                </TextLink>
                <ReimbursementStatusBadge status={request.maintenance.reimbursement.status} />
              </>
            ) : (
              <Text size="xs" tone="muted">
                Ainda sem pedido de reembolso.
              </Text>
            )}
          </Box>
        )}
        {request.status === "DISMISSED" && (
          <Text size="xs" tone="muted" className="break-words">
            Dispensado{request.resolvedByName && ` por ${request.resolvedByName}`}
            {request.resolvedAt && ` em ${formatDateTime(request.resolvedAt)}`}
            {request.resolutionNote && `: ${request.resolutionNote}`}
          </Text>
        )}

        {actions && <Box className="flex flex-wrap gap-2 pt-1">{actions}</Box>}
      </CardContent>
    </Card>
  );
}

export function MaintenanceRequestItemSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <Box className="flex items-start justify-between gap-3">
          <Skeleton shape="text" className="w-40 text-xs" />
          <Skeleton className="h-5 w-20" />
        </Box>
        <Skeleton shape="text" className="w-3/4" />
        <Skeleton shape="text" className="w-32 text-sm" />
        <Skeleton className="h-12 w-full" />
      </CardContent>
    </Card>
  );
}
