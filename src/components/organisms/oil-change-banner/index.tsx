import { Droplet } from "lucide-react";
import { Link } from "react-router-dom";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card } from "@/components/atoms/card";
import { Text } from "@/components/atoms/text";
import { OilChangeDialog } from "@/components/organisms/oil-change-dialog";
import { routeTo } from "@/constants/routes";
import type { PortalRental } from "@/types/portal";
import { formatPlate } from "@/utils/plate";

/**
 * Portal home, rule "cliente cuida do óleo": where the renter registers each
 * oil change without having to find the rental page (28/12/2026). The history
 * is one tap away, on the rental.
 */
export function OilChangeBanner({
  rental,
  showVehicle,
}: {
  rental: PortalRental;
  /** With more than one active rental: says which vehicle it is about. */
  showVehicle: boolean;
}) {
  return (
    <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
      <Box className="flex min-w-0 items-start gap-3">
        <Droplet className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
        <Box className="min-w-0 space-y-0.5">
          <Text size="base" weight="semibold">
            Trocou o óleo? Registre aqui
            {showVehicle && ` (${formatPlate(rental.vehicle.plate)})`}
          </Text>
          <Text size="sm" tone="muted">
            Envie o km, a foto do painel, a nota ou recibo e o comprovante de pagamento.
          </Text>
        </Box>
      </Box>
      <Box className="flex shrink-0 flex-wrap gap-2">
        <OilChangeDialog rentalId={rental.id} triggerLabel="Registrar troca de óleo" />
        <Button asChild size="sm" variant="outline">
          <Link to={routeTo.portalRental(rental.id)}>Ver histórico</Link>
        </Button>
      </Box>
    </Card>
  );
}
