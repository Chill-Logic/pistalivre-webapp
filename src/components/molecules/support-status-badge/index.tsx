import { Badge } from "@/components/atoms/badge";
import { supportStatusVariant } from "@/helpers/support";
import type { SupportTicketStatus } from "@/types/support";

/** The conversation's situation, with the API's label. */
export function SupportStatusBadge({
  status,
  label,
}: {
  status: SupportTicketStatus;
  label: string;
}) {
  return (
    <Badge variant={supportStatusVariant(status)} className="shrink-0">
      {label}
    </Badge>
  );
}
