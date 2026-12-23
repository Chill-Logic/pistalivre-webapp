import { Badge } from "@/components/atoms/badge";
import { isTermExpired } from "@/helpers/rental";
import type { RentalStatus } from "@/types/rental";
import { formatCalendarDate } from "@/utils/format";

/**
 * "Prazo vencido": the rental is still active but its end date passed — the
 * rent automation stopped at the end until someone ends the rental or extends
 * the date. Renders nothing otherwise.
 */
export function RentalTermBadge({
  rental,
}: {
  rental: { status: RentalStatus; endDate: string | null };
}) {
  if (!isTermExpired(rental)) return null;
  return (
    <Badge
      variant="warning"
      title={`O contrato terminou em ${formatCalendarDate(rental.endDate!)} e a cobrança parou. Encerre a locação ou estenda a data de fim.`}
    >
      Prazo vencido
    </Badge>
  );
}
