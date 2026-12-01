import { Box } from "@/components/atoms/box";
import { Text } from "@/components/atoms/text";
import { AttachmentList } from "@/components/molecules/attachment-list";
import { MaintenanceRequestStatusBadge } from "@/components/molecules/maintenance-request-status-badge";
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
            Pedido em {formatDate(request.createdAt)} · {formatMileage(request.mileage)}
          </Text>
        </Box>
        <Box className="shrink-0">
          <MaintenanceRequestStatusBadge status={request.status} />
        </Box>
      </Box>
      {request.becameMaintenance && (
        <Text size="xs" tone="muted">
          Feita em {formatCalendarDate(request.becameMaintenance.performedAt)}.
        </Text>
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
