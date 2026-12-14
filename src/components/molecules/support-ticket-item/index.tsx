import { Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { Box } from "@/components/atoms/box";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { SupportStatusBadge } from "@/components/molecules/support-status-badge";
import { SUPPORT_WAIT_ALERT_MINUTES } from "@/constants/support";
import {
  minutesSince,
  supportContactName,
  supportPreviewPrefix,
} from "@/helpers/support";
import type { SupportTicketListItem } from "@/types/support";
import { cn } from "@/utils/cn";
import { formatMinutes, formatRelativeTime } from "@/utils/format";

type SupportTicketItemProps = {
  ticket: SupportTicketListItem;
  /** `?id=…` keeping the list's filters. */
  href: string;
  active: boolean;
  currentUserName?: string;
  /** Ticking clock (the waiting time moves without a refetch). */
  now: number;
};

/** One conversation of the inbox: who, situation, last message and waiting time. */
export function SupportTicketItem({
  ticket,
  href,
  active,
  currentUserName,
  now,
}: SupportTicketItemProps) {
  const prefix = ticket.lastMessage
    ? supportPreviewPrefix(ticket.lastMessage, currentUserName)
    : null;
  const waitingMinutes =
    ticket.status === "WAITING_TEAM"
      ? minutesSince(ticket.escalatedAt ?? ticket.lastMessageAt, now)
      : null;
  const late = waitingMinutes !== null && waitingMinutes > SUPPORT_WAIT_ALERT_MINUTES;

  return (
    <Link
      to={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "block border-l-2 px-3 py-3 transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        active ? "border-l-primary bg-foreground/[0.05]" : "border-l-transparent",
      )}
    >
      <Box className="flex items-baseline gap-2">
        <Text weight="semibold" truncate className="min-w-0 flex-1">
          {supportContactName(ticket)}
        </Text>
        <Text inline size="xs" tone="muted" className="shrink-0 tabular-nums">
          {formatRelativeTime(ticket.lastMessageAt, now)}
        </Text>
      </Box>
      <Box className="mt-1 flex flex-wrap items-center gap-1.5">
        <SupportStatusBadge status={ticket.status} label={ticket.statusLabel} />
        {!ticket.customer && (
          <Text inline size="xs" tone="muted">
            {ticket.partner ? "Parceiro" : "Sem cadastro"}
          </Text>
        )}
        <Text inline size="xs" tone="muted" className="tabular-nums">
          {ticket.protocol}
        </Text>
      </Box>
      {ticket.lastMessage && (
        <Text size="xs" tone="muted" className="mt-1.5 line-clamp-2 break-words">
          {prefix && (
            <Text inline size={null} weight="medium" className="text-foreground/80">
              {prefix}:{" "}
            </Text>
          )}
          {ticket.lastMessage.text || "Anexo"}
        </Text>
      )}
      {waitingMinutes !== null && (
        <Text
          size="xs"
          weight={late ? "semibold" : "medium"}
          className={cn(
            "mt-1.5 flex items-center gap-1 tabular-nums",
            late ? "text-warning-foreground" : "text-muted-foreground",
          )}
        >
          <Clock className="size-3.5" aria-hidden />
          Esperando há {formatMinutes(waitingMinutes)}
        </Text>
      )}
    </Link>
  );
}

export function SupportTicketItemSkeleton() {
  return (
    <Box className="space-y-2 px-3 py-3">
      <Box className="flex justify-between gap-2">
        <Skeleton shape="text" className="w-36 text-sm" />
        <Skeleton shape="text" className="w-12 text-xs" />
      </Box>
      <Skeleton shape="text" className="w-28 text-xs" />
      <Skeleton shape="text" className="w-full text-xs" />
    </Box>
  );
}
