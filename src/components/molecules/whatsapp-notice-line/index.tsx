import { MessageCircle } from "lucide-react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";
import { formatDayAtTime } from "@/utils/format";

/**
 * Whether the customer/partner was told on WhatsApp about a payment, and the
 * button to tell them (again): value, receipts and, on a payout, the statement.
 */
export function WhatsAppNoticeLine({
  notifiedAt,
  onNotify,
  isPending,
}: {
  notifiedAt: string | null | undefined;
  onNotify: () => void;
  isPending: boolean;
}) {
  return (
    <Box className="flex flex-wrap items-center justify-between gap-2">
      <Text size="xs" tone="muted">
        {notifiedAt
          ? `Avisado no WhatsApp em ${formatDayAtTime(notifiedAt)}`
          : "Ainda não avisado no WhatsApp"}
      </Text>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={onNotify}
        disabled={isPending}
      >
        {isPending ? <Spinner /> : <MessageCircle />}
        {notifiedAt ? "Avisar de novo" : "Avisar no WhatsApp"}
      </Button>
    </Box>
  );
}
