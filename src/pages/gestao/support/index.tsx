import { useQueryClient } from "@tanstack/react-query";
import { MessagesSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Box } from "@/components/atoms/box";
import { Col, Row } from "@/components/atoms/grid";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/atoms/sheet";
import { EmptyState } from "@/components/molecules/empty-state";
import { PageHeader } from "@/components/molecules/page-header";
import { QueryError } from "@/components/organisms/query-error";
import {
  SupportConversation,
  SupportConversationSkeleton,
} from "@/components/organisms/support-conversation";
import { SupportMetricsStrip } from "@/components/organisms/support-metrics-strip";
import {
  SupportTicketAside,
  SupportTicketAsideSkeleton,
} from "@/components/organisms/support-ticket-aside";
import {
  SupportTicketList,
  SupportTicketListSkeleton,
} from "@/components/organisms/support-ticket-list";
import {
  DESKTOP_MEDIA_QUERY,
  EXTRA_WIDE_MEDIA_QUERY,
  WIDE_MEDIA_QUERY,
} from "@/constants/layout";
import { queryKeys } from "@/constants/query-keys";
import { SUPPORT_TAKEN_MESSAGE, SUPPORT_TAKEN_TOAST_ID } from "@/constants/support";
import { isNotFound } from "@/helpers/api-error";
import {
  useSupportTicket,
  useSupportWaitingCount,
} from "@/hooks/api/gestao/support/useSupport";
import { useMediaQuery } from "@/hooks/ui/useMediaQuery";
import { useSupportInbox } from "@/hooks/ui/useSupportInbox";
import type { SupportStatusFilter } from "@/types/support";

/**
 * Atendimento: the customers' WhatsApp conversations with the bot
 * ("Livrinho Assistente") and the team, Chatwoot style. Desktop = list, conversation
 * and side panel side by side; phone = the list, and a conversation opens
 * full screen (its side panel becomes a drawer). `?id=` opens one (the link
 * of the notices and the bell).
 */
export function SupportPage() {
  const inbox = useSupportInbox();
  const queryClient = useQueryClient();
  const isDesktop = useMediaQuery(DESKTOP_MEDIA_QUERY);
  const isWide = useMediaQuery(WIDE_MEDIA_QUERY);
  const isExtraWide = useMediaQuery(EXTRA_WIDE_MEDIA_QUERY);
  const [asideOpen, setAsideOpen] = useState(false);
  const waiting = useSupportWaitingCount();
  const ticket = useSupportTicket(inbox.ticketId);

  // No tab chosen: "Aguardando a equipe" when someone waits, otherwise all.
  const status: SupportStatusFilter | null =
    inbox.status ??
    (waiting.isError ? "all" : waiting.data === undefined ? null : waiting.data > 0 ? "waiting" : "all");

  // 404 = someone else assumed it (visible only to them now): close it.
  const gone = ticket.isError && isNotFound(ticket.error);
  const { close } = inbox;
  useEffect(() => {
    if (!gone) return;
    toast.warning(SUPPORT_TAKEN_MESSAGE, { id: SUPPORT_TAKEN_TOAST_ID });
    queryClient.invalidateQueries({
      queryKey: queryKeys.support.all,
      predicate: (query) => query.queryKey[1] !== "detail",
    });
    close();
  }, [gone, close, queryClient]);

  const list = status ? (
    <SupportTicketList
      status={status}
      onStatusChange={inbox.setStatus}
      query={inbox.query}
      onQueryChange={inbox.setQuery}
      activeId={inbox.ticketId}
      hrefFor={inbox.hrefFor}
      className="h-full"
    />
  ) : (
    <SupportTicketListSkeleton className="h-full" />
  );

  /** `pane` = beside the list; `alone` = in its place (back button); `overlay` = phone, full screen. */
  const conversation = (mode: "pane" | "alone" | "overlay") => {
    const frame = mode === "overlay" ? "h-full rounded-none border-0" : "h-full";
    if (!inbox.ticketId) {
      return (
        <EmptyState
          icon={MessagesSquare}
          title="Escolha uma conversa"
          description="As conversas aguardando a equipe aparecem primeiro."
        />
      );
    }
    if (ticket.data) {
      return (
        <SupportConversation
          ticket={ticket.data}
          onBack={mode === "pane" ? undefined : close}
          onOpenAside={isExtraWide ? undefined : () => setAsideOpen(true)}
          className={frame}
        />
      );
    }
    if (ticket.isError && !gone) {
      return <QueryError error={ticket.error} onRetry={() => ticket.refetch()} />;
    }
    return <SupportConversationSkeleton className={frame} />;
  };

  const aside = ticket.data ? (
    <SupportTicketAside ticket={ticket.data} hrefFor={inbox.hrefFor} className="h-full" />
  ) : inbox.ticketId ? (
    <SupportTicketAsideSkeleton className="h-full" />
  ) : null;

  return (
    <Box className="flex flex-col gap-4 md:h-[calc(100dvh-7rem)]">
      <PageHeader title="Atendimento" />
      <SupportMetricsStrip period={inbox.period} onPeriodChange={inbox.setPeriod} />

      {isWide ? (
        <Row className="min-h-0 flex-1">
          <Col lg={5} xl={4} xxl={3} className="h-full">
            {list}
          </Col>
          <Col lg={7} xl={5} xxl={6} className="h-full">
            {conversation("pane")}
          </Col>
          {isExtraWide && (
            <Col xl={3} className="h-full">
              {aside}
            </Col>
          )}
        </Row>
      ) : isDesktop ? (
        // Tablet / narrow window beside the sidebar: one pane at a time.
        <Box className="min-h-0 flex-1">{inbox.ticketId ? conversation("alone") : list}</Box>
      ) : (
        <>
          {list}
          {inbox.ticketId && (
            <Box className="fixed inset-0 z-50 flex flex-col bg-card pt-safe-t">
              {conversation("overlay")}
            </Box>
          )}
        </>
      )}

      {!isExtraWide && (
        <Sheet open={asideOpen && Boolean(ticket.data)} onOpenChange={setAsideOpen}>
          <SheetContent side="right" className="w-full max-w-md">
            <SheetTitle className="sr-only">Ficha do atendimento</SheetTitle>
            <SheetDescription className="sr-only">
              Cliente, locações, assuntos e linha do tempo do atendimento.
            </SheetDescription>
            {ticket.data && (
              <SupportTicketAside
                ticket={ticket.data}
                hrefFor={inbox.hrefFor}
                className="h-full rounded-none border-0 pt-12"
              />
            )}
          </SheetContent>
        </Sheet>
      )}
    </Box>
  );
}
