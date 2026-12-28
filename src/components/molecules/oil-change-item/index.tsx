import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Text } from "@/components/atoms/text";
import { AttachmentList } from "@/components/molecules/attachment-list";
import type { DocumentFile } from "@/types/document";
import type { OilChangeRow } from "@/types/rental";
import { formatCalendarDate, formatMileage } from "@/utils/format";
import { pluralize } from "@/utils/text";

type OilChangeItemProps = {
  change: OilChangeRow & { documents?: DocumentFile[] };
  intervalKm: number;
  /** Portal: "Registrada por você"; staff: who registered it. */
  audience: "customer" | "staff";
};

/** One oil change: the day, the km and the km since the previous one. */
export function OilChangeItem({ change, intervalKm, audience }: OilChangeItemProps) {
  const since =
    change.kmSincePrevious === null
      ? change.daysSincePrevious === null
        ? "Primeira troca registrada"
        : `${pluralize(change.daysSincePrevious, "dia", "dias")} desde a anterior`
      : `${formatMileage(change.kmSincePrevious)} desde a anterior${
          change.daysSincePrevious !== null
            ? ` (${pluralize(change.daysSincePrevious, "dia", "dias")})`
            : ""
        }`;
  const who = change.byCustomer
    ? audience === "customer"
      ? "Registrada por você"
      : "Registrada pelo cliente"
    : "Registrada pela equipe";

  return (
    <Box className="space-y-2 py-4">
      <Box className="flex items-start justify-between gap-3">
        <Box className="min-w-0 space-y-1">
          <Box className="flex flex-wrap items-center gap-2">
            <Text weight="medium">{formatCalendarDate(change.performedAt)}</Text>
            {change.late && (
              <Badge variant="warning">Acima de {formatMileage(intervalKm)}</Badge>
            )}
          </Box>
          <Text size="xs" tone="muted" className="tabular-nums">
            {since} · {who}
          </Text>
        </Box>
        <Text weight="semibold" className="shrink-0 tabular-nums">
          {change.mileage !== null ? formatMileage(change.mileage) : "Sem km"}
        </Text>
      </Box>
      {change.documents && change.documents.length > 0 && (
        <AttachmentList files={change.documents} collapsed={{ one: "arquivo", many: "arquivos" }} />
      )}
    </Box>
  );
}
