import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { List, ListItem } from "@/components/atoms/list";
import { Text } from "@/components/atoms/text";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { PartnerExpenseDialog } from "@/components/organisms/partner-expense-dialog";
import { RecordAttachments } from "@/components/organisms/record-attachments";
import { queryKeys } from "@/constants/query-keys";
import {
  useDeletePartnerExpense,
  usePartnerExpenses,
} from "@/hooks/api/gestao/partners/usePartnerStatement";
import type { PartnerContractVehicle } from "@/types/partner";
import { formatCalendarDate, formatCurrency } from "@/utils/format";

/**
 * "Despesas do parceiro": the partner's bills the company paid (IPVA paid
 * late, a fine of his), newest first. Each comes off the payout of the
 * period it was paid in; launch, edit, delete and attach the receipt here.
 */
export function PartnerExpensesCard({
  contractId,
  vehicles,
}: {
  contractId: string;
  vehicles: PartnerContractVehicle[];
}) {
  const expenses = usePartnerExpenses(contractId);
  const remove = useDeletePartnerExpense(contractId);
  const [confirming, setConfirming] = useState<string | null>(null);
  const items = expenses.data ?? [];
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">Despesas do parceiro</CardTitle>
        <PartnerExpenseDialog
          contractId={contractId}
          vehicles={vehicles}
          trigger={
            <Button size="sm" variant="outline" disabled={vehicles.length === 0}>
              <Plus />
              Lançar despesa
            </Button>
          }
        />
      </CardHeader>
      <CardContent className="pt-0">
        {items.length === 0 ? (
          <Text size="sm" tone="muted">
            {expenses.isPending ? "Carregando…" : "IPVA atrasado, multa do parceiro: o que a empresa pagar por ele sai do repasse."}
          </Text>
        ) : (
          <List className="divide-y">
            {items.map((expense) => (
              <ListItem key={expense.id} className="space-y-2 py-3">
                <Box className="flex items-start justify-between gap-3">
                  <Box className="min-w-0 space-y-0.5">
                    <Text weight="semibold" className="tabular-nums">
                      {expense.description} · {formatCurrency(expense.amount)}
                    </Text>
                    <Text size="xs" tone="muted">
                      Paga em {formatCalendarDate(expense.paidAt)} · {expense.vehicle}
                      {expense.rentalCode && ` · ${expense.rentalCode} · ${expense.customerName}`}
                    </Text>
                    {expense.notes && (
                      <Text size="xs" tone="muted">
                        {expense.notes}
                      </Text>
                    )}
                  </Box>
                  <Box className="flex shrink-0">
                    <PartnerExpenseDialog
                      contractId={contractId}
                      vehicles={vehicles}
                      expense={expense}
                      trigger={
                        <Button variant="ghost" size="icon" aria-label="Editar despesa">
                          <Pencil />
                        </Button>
                      }
                    />
                    <ConfirmDialog
                      open={confirming === expense.id}
                      onOpenChange={(open) => setConfirming(open ? expense.id : null)}
                      trigger={
                        <Button variant="ghost" size="icon" aria-label="Excluir despesa">
                          <Trash2 />
                        </Button>
                      }
                      title="Excluir esta despesa?"
                      description="Os comprovantes saem junto e o repasse volta ao valor sem ela."
                      confirmLabel="Excluir"
                      destructive
                      isPending={remove.isPending}
                      onConfirm={() =>
                        remove.mutate(expense.id, {
                          onSuccess: () => setConfirming(null),
                        })
                      }
                    />
                  </Box>
                </Box>
                <RecordAttachments
                  owner={{ type: "PARTNER_EXPENSE", id: expense.id }}
                  attachments={expense.documents}
                  invalidate={queryKeys.partners.contractExpenses(contractId)}
                />
              </ListItem>
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  );
}
