import { Badge } from "@/components/atoms/badge";
import type { BadgeVariantProps } from "@/components/atoms/badge/variants";
import { LABEL_MAPS } from "@/constants/label-maps";
import { useLabels } from "@/hooks/ui/useLabels";
import type { MaintenanceRequestStatus } from "@/types/maintenance-request";

const STATUS_VARIANT: Record<MaintenanceRequestStatus, BadgeVariantProps["variant"]> = {
  OPEN: "warning",
  DONE: "success",
  DISMISSED: "neutral",
};

export function MaintenanceRequestStatusBadge({ status }: { status: MaintenanceRequestStatus }) {
  const { label } = useLabels();
  return (
    <Badge variant={STATUS_VARIANT[status]}>
      {label(LABEL_MAPS.maintenanceRequestStatus, status)}
    </Badge>
  );
}
