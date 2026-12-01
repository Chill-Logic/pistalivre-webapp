import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { TextLink } from "@/components/molecules/text-link";
import { routeTo } from "@/constants/routes";
import type {
  PartnerPayoutRental,
  PartnerPayoutVehicle,
  PayoutPeriodKind,
} from "@/types/partner-payout";
import { formatCalendarDate, formatCurrency } from "@/utils/format";
import { formatPlate } from "@/utils/plate";

const days = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

/** Periods that count in this month's payout (highlighted). */
const COUNTED: ReadonlySet<PayoutPeriodKind> = new Set(["PAID", "LATE"]);

/** What happened to the rental's days this month, in words. */
function rentalDays(r: PartnerPayoutRental): string[] {
  return [
    `${days(r.paidDays)} ${r.paidDays === 1 ? "pago" : "pagos"}`,
    r.latePaidDays ? `${days(r.latePaidDays)} de meses anteriores pagos agora` : null,
    r.unpaidDays ? `${days(r.unpaidDays)} em aberto` : null,
    r.paidLaterDays ? `${days(r.paidLaterDays)} pagos depois (entram no mês do pagamento)` : null,
    r.upcomingDays ? `${days(r.upcomingDays)} ainda não vencidos` : null,
    r.waivedDays ? `${days(r.waivedDays)} abonados ou sem cobrança` : null,
    r.discountDays ? `${days(r.discountDays)} só com desconto` : null,
  ].filter((x): x is string => x != null);
}

/** One vehicle of the month: its rentals' days, its maintenance and its net. */
export function PartnerPayoutVehicleCard({
  vehicle,
  isFixed,
}: {
  vehicle: PartnerPayoutVehicle;
  isFixed: boolean;
}) {
  const plate = vehicle.plate ? formatPlate(vehicle.plate) : "Veículo";
  const lines = [
    isFixed
      ? { label: "Valor dos dias", value: vehicle.gross }
      : { label: "Parte do parceiro", value: vehicle.gross },
    vehicle.fee ? { label: "Taxa da empresa", value: -vehicle.fee } : null,
    vehicle.maintenanceShare ? { label: "Manutenção descontada", value: -vehicle.maintenanceShare } : null,
  ].filter((x): x is { label: string; value: number } => x != null);

  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <Box className="min-w-0 flex-1 space-y-1">
          <CardTitle className="text-base">
            <TextLink to={routeTo.vehicle(vehicle.vehicleId)}>{plate}</TextLink>
          </CardTitle>
          <Text size="xs" tone="muted" truncate>
            {vehicle.label} · {days(vehicle.contractDays)} no contrato
          </Text>
        </Box>
        <Box className="shrink-0 text-right">
          <Text size="xs" tone="muted">Líquido</Text>
          <Text size="lg" weight="bold" className="tabular-nums">
            {formatCurrency(vehicle.net)}
          </Text>
        </Box>
      </CardHeader>
      <CardContent className="space-y-4">
        <List className="divide-y">
          {vehicle.rentals.length === 0 && (
            <ListItem className="py-2">
              <Text size="sm" tone="muted">Sem locação no mês: veículo parado.</Text>
            </ListItem>
          )}
          {vehicle.rentals.map((r) => (
            <ListItem key={r.rentalId} className="space-y-1 py-2">
              <Box className="flex flex-wrap items-baseline justify-between gap-2">
                <Text size="sm" weight="semibold" className="min-w-0">
                  <TextLink to={routeTo.rental(r.rentalId)}>{r.code}</TextLink>
                  <Text inline size={null} tone="muted" weight="normal">
                    {" "}· {r.customerName}
                  </Text>
                </Text>
                <Text size="xs" tone="muted" className="tabular-nums">
                  recebido {formatCurrency(r.received)}
                </Text>
              </Box>
              {r.periods.length > 0 ? (
                <List className="space-y-0.5">
                  {r.periods.map((p) => (
                    <ListItem key={`${p.kind}-${p.from}`}>
                      <Text
                        size="xs"
                        tone={COUNTED.has(p.kind) ? "foreground" : "muted"}
                        weight={COUNTED.has(p.kind) ? "medium" : "normal"}
                        className="tabular-nums"
                      >
                        {p.text}
                      </Text>
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Text size="xs" tone="muted">
                  {rentalDays(r).join(" · ")}
                </Text>
              )}
            </ListItem>
          ))}
        </List>

        {vehicle.maintenances.length > 0 && (
          <Box className="space-y-2">
            <Text size="xs" weight="semibold" tone="muted">
              Manutenções do mês
            </Text>
            <List className="space-y-1">
              {vehicle.maintenances.map((m) => (
                <ListItem key={m.id} className="flex flex-wrap items-baseline justify-between gap-2">
                  <Text size="xs" className="min-w-0">
                    {formatCalendarDate(m.performedAt)}
                    {m.description ? ` · ${m.description}` : ""}
                    <Text inline size={null} tone="muted">
                      {" "}· {m.payerLabel}
                    </Text>
                  </Text>
                  <Box className="flex items-center gap-2">
                    {!m.counted && <Badge variant="outline">não entra</Badge>}
                    <Text size="xs" className="tabular-nums">
                      {m.cost != null ? formatCurrency(m.cost) : "sem valor"}
                    </Text>
                  </Box>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        <List className="space-y-1 border-t pt-3">
          {!isFixed && (
            <ListItem className="flex justify-between gap-2">
              <Text size="xs" tone="muted">Aluguel recebido</Text>
              <Text size="xs" className="tabular-nums">{formatCurrency(vehicle.received)}</Text>
            </ListItem>
          )}
          {lines.map((line) => (
            <ListItem key={line.label} className="flex justify-between gap-2">
              <Text size="xs" tone="muted">{line.label}</Text>
              <Text size="xs" className="tabular-nums">
                {line.value < 0 ? `− ${formatCurrency(-line.value)}` : formatCurrency(line.value)}
              </Text>
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  );
}

export function PartnerPayoutVehicleCardSkeleton() {
  return (
    <Card className="h-full">
      <CardContent className="space-y-3 p-4 md:p-6">
        <Box className="flex justify-between">
          <Skeleton shape="text" className="w-24 text-base" />
          <Skeleton shape="text" className="w-20 text-lg" />
        </Box>
        <Skeleton shape="text" className="w-full text-sm" />
        <Skeleton shape="text" className="w-2/3 text-xs" />
        <Skeleton shape="text" className="w-1/2 text-xs" />
      </CardContent>
    </Card>
  );
}
