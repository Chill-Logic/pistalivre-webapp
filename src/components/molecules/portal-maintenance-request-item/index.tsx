import { Box } from "@/components/atoms/box";
import { Text } from "@/components/atoms/text";
import { AttachmentList } from "@/components/molecules/attachment-list";
import { MaintenanceRequestKindBadge } from "@/components/molecules/maintenance-request-kind-badge";
import { MaintenanceRequestStatusBadge } from "@/components/molecules/maintenance-request-status-badge";
import { ReimbursementStatusBadge } from "@/components/molecules/reimbursement-status-badge";
import type { PortalMaintenanceRequest } from "@/types/maintenance-request";
import { formatCalendarDate, formatDate, formatMileage } from "@/utils/format";

/** One of the renter's maintenance requests: what, km, and what the team did. */
export function PortalMaintenanceRequestItem({ request }: { request: PortalMaintenanceRequest }) {
  return (
    <Box className="space-y-2 py-4">
      <Box className="flex items-start justify-between gap-3">
        <Box className="min-w-0">
          <Text weight="medium" className="whitespace-pre-line break-words">
            {request.description}
          </Text>
          <Text size="xs" tone="muted" className="tabular-nums">
            Pedido em {formatDate(request.createdAt)}{request.mileage !== null && ` · ${formatMileage(request.mileage)}`}
          </Text>
        </Box>
        <Box className="flex shrink-0 flex-wrap justify-end gap-1">
          <MaintenanceRequestKindBadge kind={request.kind} />
          <MaintenanceRequestStatusBadge status={request.status} />
        </Box>
      </Box>
      {request.becameMaintenance && (
        <Box className="flex flex-wrap items-center gap-2">
          <Text size="xs" tone="muted">
            {request.becameMaintenance.paidByCustomer
              ? `Você pagou a manutenção de ${formatCalendarDate(request.becameMaintenance.performedAt)}.`
              : `Feita em ${formatCalendarDate(request.becameMaintenance.performedAt)}.`}
            {request.becameMaintenance.paidByCustomer &&
              !request.becameMaintenance.reimbursementStatus &&
              " Peça o reembolso em Manutenções."}
          </Text>
          {request.becameMaintenance.reimbursementStatus && (
            <Box className="flex items-center gap-1">
              <Text size="xs" tone="muted">
                Reembolso:
              </Text>
              <ReimbursementStatusBadge status={request.becameMaintenance.reimbursementStatus} />
            </Box>
          )}
        </Box>
      )}
      {request.status === "DISMISSED" && request.resolutionNote && (
        <Text size="xs" tone="muted" className="break-words">
          Dispensado: {request.resolutionNote}
        </Text>
      )}
      <AttachmentList files={request.documents} />
    </Box>
  );
}
