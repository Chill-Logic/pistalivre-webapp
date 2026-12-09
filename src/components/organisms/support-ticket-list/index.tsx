import { Inbox } from "lucide-react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card } from "@/components/atoms/card";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { EmptyState } from "@/components/molecules/empty-state";
import { LoadMoreSentinel } from "@/components/molecules/load-more-sentinel";
import { SearchInput } from "@/components/molecules/search-input";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import {
  SupportTicketItem,
  SupportTicketItemSkeleton,
} from "@/components/molecules/support-ticket-item";
import { QueryError } from "@/components/organisms/query-error";
import { SUPPORT_TABS } from "@/constants/support";
import { useMe } from "@/hooks/api/comum/session/useMe";
import { useSupportTickets } from "@/hooks/api/gestao/support/useSupport";
import { useNow } from "@/hooks/ui/useNow";
import type { SupportStatusFilter } from "@/types/support";
import { cn } from "@/utils/cn";

const EMPTY: Record<SupportStatusFilter, string> = {
  waiting: "Ninguém aguardando a equipe",
  human: "Nenhum atendimento com você agora",
  bot: "O estagiário não está atendendo ninguém",
  closed: "Nenhum atendimento encerrado",
  open: "Nenhum atendimento aberto",
  all: "Nenhum atendimento ainda",
};

type SupportTicketListProps = {
  status: SupportStatusFilter;
  onStatusChange: (status: SupportStatusFilter) => void;
  query: string;
  onQueryChange: (query: string) => void;
  activeId: string | null;
  hrefFor: (id: string) => string;
  className?: string;
};

/**
 * The inbox: tabs by situation (with counters), search by name, phone or
 * protocol, and the conversations, most recent first, 30 at a time. Only
 * the conversations without an owner and my own come back (owner's rule).
 */
export function SupportTicketList({
  status,
  onStatusChange,
  query,
  onQueryChange,
  activeId,
  hrefFor,
  className,
}: SupportTicketListProps) {
  const tickets = useSupportTickets({ status, q: query });
  const me = useMe();
  const now = useNow();
  const pages = tickets.data?.pages ?? [];
  const items = pages.flatMap((page) => page.items);
  const counts = pages[0]?.counts;
  const total = pages[0]?.total ?? 0;

  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <Box className="space-y-3 border-b p-3">
        <Box
          role="group"
          aria-label="Situação"
          // Wraps instead of scrolling sideways: a hidden scroll left "Estagiário",
          // "Encerrados" and "Todos" out of sight in the narrow column.
          className="flex flex-wrap gap-1.5"
        >
          {SUPPORT_TABS.map((tab) => {
            const active = tab.value === status;
            const count = counts ? tab.count(counts) : null;
            const alert = tab.value === "waiting" && (count ?? 0) > 0;
            return (
              <Button
                key={tab.value}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={active}
                onClick={() => onStatusChange(tab.value)}
                className={cn(
                  "shrink-0 gap-1.5 bg-card",
                  active &&
                    "border-foreground/40 bg-foreground/[0.06] hover:bg-foreground/[0.06]",
                )}
              >
                {tab.label}
                {count !== null && (
                  <Text
                    inline
                    size="xs"
                    weight="semibold"
                    className={cn(
                      "rounded px-1 tabular-nums",
                      alert
                        ? "bg-warning text-warning-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {count}
                  </Text>
                )}
              </Button>
            );
          })}
        </Box>
        <SearchInput
          value={query}
          onSearch={onQueryChange}
          placeholder="Buscar por nome, telefone ou protocolo"
        />
      </Box>
      <Box className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto">
        {tickets.isPending && <SupportTicketListSkeletonRows />}
        {tickets.isError && !tickets.data && (
          <Box className="p-3">
            <QueryError
              error={tickets.error}
              onRetry={() => tickets.refetch()}
            />
          </Box>
        )}
        {tickets.data && items.length === 0 && (
          <Box className="p-3">
            <EmptyState
              icon={Inbox}
              title={query ? "Nenhuma conversa encontrada" : EMPTY[status]}
              description={
                query ? "Confira o nome, o telefone ou o protocolo." : undefined
              }
            />
          </Box>
        )}
        {items.length > 0 && (
          <Box
            className={cn(
              "divide-y transition-opacity",
              tickets.isPlaceholderData && "opacity-60",
            )}
          >
            {items.map((ticket) => (
              <SupportTicketItem
                key={ticket.id}
                ticket={ticket}
                href={hrefFor(ticket.id)}
                active={ticket.id === activeId}
                currentUserName={me.data?.name}
                now={now}
              />
            ))}
            <LoadMoreSentinel
              loaded={items.length}
              total={total}
              hasNextPage={Boolean(tickets.hasNextPage)}
              isFetchingNextPage={tickets.isFetchingNextPage}
              onLoadMore={tickets.fetchNextPage}
            />
          </Box>
        )}
      </Box>
    </Card>
  );
}

function SupportTicketListSkeletonRows() {
  return (
    <SkeletonRegion label="Carregando conversas…" className="divide-y">
      {Array.from({ length: 6 }, (_, index) => (
        <SupportTicketItemSkeleton key={index} />
      ))}
    </SkeletonRegion>
  );
}

/** The list's frame while the default tab is being decided. */
export function SupportTicketListSkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <SkeletonRegion label="Carregando conversas…">
        <Box className="space-y-3 border-b p-3">
          <Box className="flex gap-1.5">
            {[36, 28, 24, 22].map((width) => (
              <Skeleton
                key={width}
                className="h-9 shrink-0 md:h-8"
                style={{ width: `${width * 4}px` }}
              />
            ))}
          </Box>
          <Skeleton className="h-11 w-full md:h-9" />
        </Box>
        <Box className="divide-y">
          {Array.from({ length: 6 }, (_, index) => (
            <SupportTicketItemSkeleton key={index} />
          ))}
        </Box>
      </SkeletonRegion>
    </Card>
  );
}
