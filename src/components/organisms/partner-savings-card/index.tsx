import { PiggyBank, Trash2 } from "lucide-react";
import { useState } from "react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { PartnerSavingDialog } from "@/components/organisms/partner-saving-dialog";
import {
  useDeletePartnerSaving,
  usePartnerSavings,
} from "@/hooks/api/gestao/partners/usePartnerStatement";
import type { PartnerSavingsMovement } from "@/types/partner-statement";
import { formatCalendarDate, formatCurrency } from "@/utils/format";

const SHOWN = 5;

function movementDetail(m: PartnerSavingsMovement) {
  if (m.kind === "SEPARATED") return m.notes;
  if (m.fromBox <= 0) return "Saiu do caixa geral";
  if (m.fromCash <= 0) return "Saiu da caixinha";
  return `${formatCurrency(m.fromBox)} da caixinha · ${formatCurrency(m.fromCash)} do caixa geral`;
}

/**
 * "Caixinha do parceiro" (gestão only): the partner's money still mixed in
 * the company's cash ("Falta separar"), what is set apart and the history.
 * A payout comes off the box first; what is missing came from the cash.
 */
export function PartnerSavingsCard({ contractId }: { contractId: string }) {
  const savings = usePartnerSavings(contractId);
  const remove = useDeletePartnerSaving(contractId);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const data = savings.data;
  const movements = data?.movements ?? [];
  const shown = showAll ? movements : movements.slice(0, SHOWN);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">Caixinha do parceiro</CardTitle>
        <PartnerSavingDialog
          contractId={contractId}
          suggested={data?.toSave ?? 0}
          trigger={
            <Button size="sm" variant={data && data.toSave > 0 ? "default" : "outline"} disabled={!data}>
              <PiggyBank />
              Separar
            </Button>
          }
        />
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        {!data ? (
          <Box className="space-y-2" aria-busy>
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-4 w-48" />
          </Box>
        ) : (
          <>
            <Box className="space-y-1">
              <Text size="xs" tone="muted">
                Falta separar
              </Text>
              <Text size="2xl" weight="semibold" className="tabular-nums">
                {formatCurrency(data.toSave)}
              </Text>
              <Text size="xs" tone="muted" className="tabular-nums">
                Guardado {formatCurrency(data.saved)} · do parceiro no caixa {formatCurrency(data.owed)}
              </Text>
              {data.overSaved > 0 && (
                <Text size="xs" tone="destructive" className="tabular-nums">
                  Separado a mais: {formatCurrency(data.overSaved)}
                </Text>
              )}
            </Box>
            {movements.length > 0 && (
              <List className="divide-y border-t">
                {shown.map((m) => (
                  <ListItem key={`${m.kind}-${m.id}`} className="flex items-start justify-between gap-3 py-2.5">
                    <Box className="min-w-0 space-y-0.5">
                      <Text weight="medium" className="tabular-nums">
                        {m.kind === "SEPARATED" ? "Separado" : "Repasse pago"} · {formatCurrency(m.amount)}
                      </Text>
                      <Text size="xs" tone="muted" className="tabular-nums">
                        {[formatCalendarDate(m.date), movementDetail(m), `guardado ${formatCurrency(m.balance)}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                    </Box>
                    {m.kind === "SEPARATED" && (
                      <ConfirmDialog
                        open={confirming === m.id}
                        onOpenChange={(open) => setConfirming(open ? m.id : null)}
                        trigger={
                          <Button variant="ghost" size="icon" aria-label="Excluir separação">
                            <Trash2 />
                          </Button>
                        }
                        title="Excluir esta separação?"
                        description="O valor volta para o Falta separar."
                        confirmLabel="Excluir"
                        destructive
                        isPending={remove.isPending}
                        onConfirm={() => remove.mutate(m.id, { onSuccess: () => setConfirming(null) })}
                      />
                    )}
                  </ListItem>
                ))}
              </List>
            )}
            {movements.length > SHOWN && (
              <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
                {showAll ? "Mostrar menos" : `Ver todos (${movements.length})`}
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
