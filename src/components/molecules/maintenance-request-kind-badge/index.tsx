import { Badge } from "@/components/atoms/badge";
import { LABEL_MAPS } from "@/constants/label-maps";
import { useLabels } from "@/hooks/ui/useLabels";
import type { MaintenanceRequestKind } from "@/types/maintenance-request";

/** Preventiva | Corretiva; nothing for requests made before 05/12/2026. */
export function MaintenanceRequestKindBadge({ kind }: { kind: MaintenanceRequestKind | null }) {
  const { label } = useLabels();
  if (!kind) return null;
  return <Badge variant="outline">{label(LABEL_MAPS.maintenanceRequestKind, kind)}</Badge>;
}
