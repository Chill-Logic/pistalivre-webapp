import { Settings2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Text } from "@/components/atoms/text";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { MaintenanceRequestKindBadge } from "@/components/molecules/maintenance-request-kind-badge";
import { MaintenanceRequestStatusBadge } from "@/components/molecules/maintenance-request-status-badge";
import { OilChangeItem } from "@/components/molecules/oil-change-item";
import { SelectField } from "@/components/molecules/select-field";
import { SwitchField } from "@/components/molecules/switch-field";
import { ListCard, ListCardSkeleton, ListRowSkeleton } from "@/components/organisms/list-card";
import { QueryError } from "@/components/organisms/query-error";
import { LABEL_MAPS } from "@/constants/label-maps";
import { useCareHistory, useSetMaintenanceRule } from "@/hooks/api/gestao/rentals/useCareHistory";
import { useLabels } from "@/hooks/ui/useLabels";
import type { MaintenanceRule, RentalDetail } from "@/types/rental";
import { formatCalendarDate, formatDate, formatMileage } from "@/utils/format";
import { pluralize } from "@/utils/text";

type RuleRental = Pick<RentalDetail, "id" | "maintenanceRule" | "allowsReimbursement">;

const RULE_EFFECT: Record<MaintenanceRule, string> = {
  COMPANY:
    "O portal do cliente mostra o reembolso: ele registra o que pagou e pede de volta.",
  CUSTOMER_OIL:
    "O portal do cliente mostra \"Trocas de óleo\", onde ele registra cada troca com o km e a foto do painel. O contrato não muda: vale o que foi assinado.",
};

/**
 * "Histórico de cuidados" (05/12/2026): the maintenance rule of the rental
 * and what was done to the vehicle — oil changes with the km between them
 * (gaps above the interval highlighted), revisions and requests. It is what
 * weighs at the end of a fidelity contract.
 */
export function RentalCareHistoryCard({ rental }: { rental: RuleRental }) {
  const history = useCareHistory(rental.id);
  const { label } = useLabels();

  if (history.isPending) return <RentalCareHistoryCardSkeleton />;
  if (history.isError) {
    return <QueryError error={history.error} onRetry={() => history.refetch()} />;
  }
  const { oil, requests, maintenances, oilIntervalKm } = history.data;
  const isEmpty = oil.changes.length === 0 && requests.length === 0 && maintenances.length === 0;

  return (
    <ListCard
      title="Histórico de cuidados"
      empty={`${label(LABEL_MAPS.maintenanceRule, rental.maintenanceRule)}. Nenhuma troca de óleo, revisão ou pedido nesta locação.`}
      isEmpty={isEmpty}
      actions={<MaintenanceRuleControl rental={rental} />}
    >
      <Box className="flex flex-wrap items-center gap-2 py-3">
        <Badge variant={rental.maintenanceRule === "CUSTOMER_OIL" ? "warning" : "neutral"}>
          {label(LABEL_MAPS.maintenanceRule, rental.maintenanceRule)}
        </Badge>
        {rental.maintenanceRule === "CUSTOMER_OIL" && rental.allowsReimbursement && (
          <Badge variant="neutral">Pode pedir reembolso</Badge>
        )}
        {oil.kmSinceLastChange !== null && oil.kmSinceLastChange > 0 && (
          <Text size="xs" tone={oil.overdue ? "destructive" : "muted"} className="tabular-nums">
            {formatMileage(oil.kmSinceLastChange)} desde a última troca de óleo
            {oil.lastKnownMileageAt ? ` (último km: ${formatDate(oil.lastKnownMileageAt)})` : ""}
          </Text>
        )}
        {oil.lateCount > 0 && (
          <Text size="xs" tone="destructive">
            {pluralize(oil.lateCount, "troca acima", "trocas acima")} de {formatMileage(oilIntervalKm)}
          </Text>
        )}
      </Box>
      {oil.changes.length > 0 && (
        <Box className="py-2">
          <Text size="sm" weight="medium">
            Trocas de óleo
          </Text>
          <Box className="divide-y">
            {[...oil.changes].reverse().map((change) => (
              <OilChangeItem key={change.id} change={change} intervalKm={oilIntervalKm} audience="staff" />
            ))}
          </Box>
        </Box>
      )}
      {maintenances.length > 0 && (
        <Box className="space-y-2 py-3">
          <Text size="sm" weight="medium">
            Revisões e outras manutenções
          </Text>
          {[...maintenances].reverse().map((m) => (
            <Box key={m.id} className="flex items-start justify-between gap-3">
              <Box className="min-w-0">
                <Text size="sm">
                  {formatCalendarDate(m.performedAt)} · {label(LABEL_MAPS.maintenanceType, m.type)}
                </Text>
                {m.description && (
                  <Text size="xs" tone="muted" className="break-words">
                    {m.description}
                  </Text>
                )}
              </Box>
              <Text size="sm" className="shrink-0 tabular-nums">
                {m.mileage !== null ? formatMileage(m.mileage) : "Sem km"}
              </Text>
            </Box>
          ))}
        </Box>
      )}
      {requests.length > 0 && (
        <Box className="space-y-2 py-3">
          <Text size="sm" weight="medium">
            Pedidos de manutenção
          </Text>
          {[...requests].reverse().map((r) => (
            <Box key={r.id} className="flex items-start justify-between gap-3">
              <Box className="min-w-0">
                <Text size="sm" className="break-words">
                  {r.description}
                </Text>
                <Text size="xs" tone="muted" className="tabular-nums">
                  {formatDate(r.createdAt)}{r.mileage !== null && ` · ${formatMileage(r.mileage)}`}
                </Text>
              </Box>
              <Box className="flex shrink-0 flex-wrap justify-end gap-1">
                <MaintenanceRequestKindBadge kind={r.kind} />
                <MaintenanceRequestStatusBadge status={r.status} />
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </ListCard>
  );
}

/** "Regra de manutenção": pick, read what changes in the portal, confirm. */
function MaintenanceRuleControl({ rental }: { rental: RuleRental }) {
  const { options } = useLabels();
  const setRule = useSetMaintenanceRule(rental.id);
  const [open, setOpen] = useState(false);
  const [rule, setRuleValue] = useState<MaintenanceRule>(rental.maintenanceRule);
  // The switch only exists on "cliente cuida do óleo", where it starts off.
  const savedRefunds = rental.maintenanceRule === "CUSTOMER_OIL" && rental.allowsReimbursement;
  const [refunds, setRefunds] = useState(savedRefunds);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (setRule.isPending) return;
        setOpen(next);
        if (!next) return;
        setRuleValue(rental.maintenanceRule);
        setRefunds(savedRefunds);
      }}
      trigger={
        <Button type="button" size="sm" variant="outline">
          <Settings2 />
          Regra de manutenção
        </Button>
      }
      title="Regra de manutenção"
      description={
        <Box className="space-y-3">
          <SelectField
            label="Quem paga o quê"
            value={rule}
            options={options(LABEL_MAPS.maintenanceRule)}
            onChange={(value) => setRuleValue(value as MaintenanceRule)}
            disabled={setRule.isPending}
          />
          <Text size="sm" tone="muted">
            {RULE_EFFECT[rule]}
          </Text>
          {rule === "CUSTOMER_OIL" && (
            <SwitchField
              label="Pode pedir reembolso"
              hint="Para despesa que a equipe autorizou (ex.: pastilha de freio). Desligado, o portal não mostra o reembolso."
              checked={refunds}
              onChange={setRefunds}
              disabled={setRule.isPending}
            />
          )}
        </Box>
      }
      confirmLabel="Salvar"
      isPending={setRule.isPending}
      onConfirm={() => {
        const allowsReimbursement = rule === "CUSTOMER_OIL" ? refunds : undefined;
        if (rule === rental.maintenanceRule && refunds === savedRefunds) {
          setOpen(false);
          return;
        }
        setRule.mutate({ rule, allowsReimbursement }, { onSuccess: () => setOpen(false) });
      }}
    />
  );
}

export function RentalCareHistoryCardSkeleton() {
  return <ListCardSkeleton rows={2} row={<ListRowSkeleton />} />;
}
