import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { List, ListItem } from "@/components/atoms/list";
import { Text } from "@/components/atoms/text";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { WhatsAppNoticeLine } from "@/components/molecules/whatsapp-notice-line";
import { RecordAttachments } from "@/components/organisms/record-attachments";
import { queryKeys } from "@/constants/query-keys";
import {
  useDeletePartnerPayout,
  useNotifyPartnerPayout,
} from "@/hooks/api/gestao/partners/usePartnerStatement";
import type { PartnerPayoutPayment } from "@/types/partner-statement";
import { formatCalendarDate, formatCurrency } from "@/utils/format";

/**
 * The payouts recorded (newest first): what each paid, which months it
 * closed, the receipts (attach later is fine: it usually comes after the
 * money). A wrong one is deleted and the months it closed reopen. Each one
 * says whether the partner got it on WhatsApp, with the button to send it.
 */
export function PartnerPayoutPaymentsCard({
  contractId,
  payments,
}: {
  contractId: string;
  payments: PartnerPayoutPayment[];
}) {
  const remove = useDeletePartnerPayout(contractId);
  const notify = useNotifyPartnerPayout(contractId);
  const [confirming, setConfirming] = useState<string | null>(null);
  if (payments.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Repasses pagos</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <List className="divide-y">
          {payments.map((payment) => (
            <ListItem key={payment.id} className="space-y-2 py-3">
              <Box className="flex items-start justify-between gap-3">
                <Box className="min-w-0 space-y-0.5">
                  <Text weight="semibold" className="tabular-nums">
                    {formatCurrency(payment.amount)} em{" "}
                    {formatCalendarDate(payment.paidAt)}
                  </Text>
                  <Text size="xs" tone="muted">
                    Referente a {payment.referenceLabel}
                    {payment.allocations.length > 0 &&
                      ` · abateu ${payment.allocations
                        .map((a) => `${a.monthLabel} (${formatCurrency(a.amount)})`)
                        .join(", ")}`}
                    {payment.credit > 0 &&
                      ` · ${formatCurrency(payment.credit)} de crédito`}
                  </Text>
                  {payment.notes && (
                    <Text size="xs" tone="muted">
                      {payment.notes}
                    </Text>
                  )}
                </Box>
                <ConfirmDialog
                  open={confirming === payment.id}
                  onOpenChange={(open) => setConfirming(open ? payment.id : null)}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Excluir repasse"
                    >
                      <Trash2 />
                    </Button>
                  }
                  title="Excluir este repasse?"
                  description="Os comprovantes saem junto e os meses que ele fechou reabrem."
                  confirmLabel="Excluir"
                  destructive
                  isPending={remove.isPending}
                  onConfirm={() =>
                    remove.mutate(payment.id, {
                      onSuccess: () => setConfirming(null),
                    })
                  }
                />
              </Box>
              <RecordAttachments
                owner={{ type: "PARTNER_PAYOUT_PAYMENT", id: payment.id }}
                attachments={payment.documents}
                invalidate={queryKeys.partners.contractAccount(contractId)}
              />
              <WhatsAppNoticeLine
                notifiedAt={payment.notifiedAt}
                onNotify={() => notify.mutate(payment.id)}
                isPending={notify.isPending && notify.variables === payment.id}
              />
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  );
}
