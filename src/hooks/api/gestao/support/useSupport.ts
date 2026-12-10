import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import {
  SUPPORT_PAGE_SIZE,
  SUPPORT_TYPING_PING_MS,
  SUPPORT_TAKEN_MESSAGE,
  SUPPORT_TAKEN_TOAST_ID,
} from "@/constants/support";
import { errorMessage, isNotFound } from "@/helpers/api-error";
import { isSupportProviderError, isSupportTakenError } from "@/helpers/support";
import { supportService } from "@/services/api/gestao/support.service";
import type {
  SupportMetricsPeriod,
  SupportTicketDetail,
  SupportTicketListParams,
} from "@/types/support";

/** A missed socket (sleeping laptop, flaky 4G) still catches up. */
const SAFETY_REFETCH_MS = 2 * 60_000;

/**
 * The inbox list, 30 at a time (scrolling loads the next page). Changing the
 * tab or the search keeps the previous list on screen (dimmed) until the new
 * one arrives. `support.updated` on the socket refreshes it.
 */
export function useSupportTickets(
  params: SupportTicketListParams,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.support.list(params),
    queryFn: ({ pageParam }) =>
      supportService.list({
        ...params,
        page: pageParam,
        pageSize: SUPPORT_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0);
      return loaded < last.total && last.items.length > 0
        ? pages.length + 1
        : undefined;
    },
    placeholderData: keepPreviousData,
    refetchInterval: SAFETY_REFETCH_MS,
    enabled,
  });
}

/**
 * The open conversation. 404 = it is someone else's now (a conversation
 * someone assumed is visible only to them): no retry, the page closes it.
 */
export function useSupportTicket(id: string | null) {
  return useQuery({
    queryKey: queryKeys.support.detail(id ?? ""),
    queryFn: () => supportService.get(id ?? ""),
    enabled: Boolean(id),
    retry: (count, error) => !isNotFound(error) && count < 2,
    refetchInterval: SAFETY_REFETCH_MS,
  });
}

export function useSupportMetrics(period: SupportMetricsPeriod) {
  return useQuery({
    queryKey: queryKeys.support.metrics(period),
    queryFn: () => supportService.metrics(period),
    placeholderData: keepPreviousData,
    refetchInterval: SAFETY_REFETCH_MS,
  });
}

/**
 * How many conversations wait for the team (the sidebar counter and the
 * inbox's default tab): one row of the "waiting" list, read from `counts`.
 */
export function useSupportWaitingCount() {
  return useQuery({
    queryKey: queryKeys.support.waitingCount(),
    queryFn: () =>
      supportService.list({ status: "waiting", q: "", page: 1, pageSize: 1 }),
    select: (data) => data.counts.waiting,
    staleTime: 30_000,
    refetchInterval: SAFETY_REFETCH_MS,
  });
}

/** The action answered the updated ticket: show it now, refresh the rest. */
function applyTicket(queryClient: QueryClient, ticket: SupportTicketDetail) {
  queryClient.setQueryData(queryKeys.support.detail(ticket.id), ticket);
  queryClient.invalidateQueries({
    queryKey: queryKeys.support.all,
    predicate: (query) => query.queryKey[1] !== "detail",
  });
}

/** Someone else took it meanwhile: one notice, and the list without it. */
function onTaken(queryClient: QueryClient, error: unknown) {
  if (!isSupportTakenError(error)) return false;
  toast.warning(SUPPORT_TAKEN_MESSAGE, { id: SUPPORT_TAKEN_TOAST_ID });
  queryClient.invalidateQueries({ queryKey: queryKeys.support.all });
  return true;
}

export function useAssumeSupportTicket(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => supportService.assume(id),
    onSuccess: (ticket) => {
      applyTicket(queryClient, ticket);
      toast.success("Atendimento assumido. O estagiário para de responder.");
    },
    onError: (error) => {
      if (!onTaken(queryClient, error)) toast.error(errorMessage(error));
    },
  });
}

/** "Devolver ao estagiário": the bot answers again. */
export function useGiveBackSupportTicket(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => supportService.giveBack(id),
    onSuccess: (ticket) => {
      applyTicket(queryClient, ticket);
      toast.success("Atendimento devolvido ao estagiário.");
    },
    onError: (error) => {
      if (!onTaken(queryClient, error)) toast.error(errorMessage(error));
    },
  });
}

/** Errors stay with the dialog (it shows the message). */
export function useCloseSupportTicket(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      note,
      farewell,
    }: {
      note: string | null;
      farewell: boolean;
    }) => supportService.close(id, note, farewell),
    onSuccess: (ticket) => {
      applyTicket(queryClient, ticket);
      toast.success("Atendimento encerrado.");
    },
    onError: (error) => {
      onTaken(queryClient, error);
    },
  });
}

/**
 * Sends through WhatsApp (answering a conversation not with the team takes
 * it). When the bridge fails the message is still recorded as FAILED: the
 * conversation reloads to show it with the error.
 */
export function useSendSupportMessage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => supportService.sendMessage(id, text),
    onSuccess: (ticket) => applyTicket(queryClient, ticket),
    onError: (error) => {
      if (onTaken(queryClient, error)) return;
      if (isSupportProviderError(error)) {
        queryClient.invalidateQueries({ queryKey: queryKeys.support.all });
        toast.error(
          "A mensagem não saiu pelo WhatsApp. Ela ficou na conversa com o erro.",
        );
        return;
      }
      toast.error(errorMessage(error));
    },
  });
}

/**
 * "digitando…" for the customer while someone writes in the reply box: a
 * ping at most every few seconds while the text changes, and "stopped" when
 * the box empties, the message goes or the conversation closes. Best effort:
 * a failed ping never bothers whoever is typing.
 */
export function useSupportTyping(id: string, enabled: boolean) {
  const lastPing = useRef(0);
  const ping = useCallback(
    (typing: boolean) => {
      void supportService.typing(id, typing).catch(() => undefined);
    },
    [id],
  );
  const stop = useCallback(() => {
    if (!lastPing.current) return;
    lastPing.current = 0;
    ping(false);
  }, [ping]);
  const onText = useCallback(
    (text: string) => {
      if (!enabled) return;
      if (!text.trim()) return stop();
      const now = Date.now();
      if (now - lastPing.current < SUPPORT_TYPING_PING_MS) return;
      lastPing.current = now;
      ping(true);
    },
    [enabled, ping, stop],
  );
  // Leaving the conversation (or it closing) ends the "digitando…".
  useEffect(() => stop, [stop]);
  useEffect(() => {
    if (!enabled) stop();
  }, [enabled, stop]);
  return { onText, stop };
}

/**
 * The conversation is on screen: the customer's newest messages get the blue
 * ticks. Once per new customer message, only while the tab is visible.
 */
export function useMarkSupportRead(
  id: string,
  lastCustomerMessageId: string | null,
  enabled: boolean,
) {
  const marked = useRef<string | null>(null);
  useEffect(() => {
    if (!enabled || !lastCustomerMessageId) return;
    const mark = () => {
      if (document.visibilityState !== "visible") return;
      const key = `${id}:${lastCustomerMessageId}`;
      if (marked.current === key) return;
      marked.current = key;
      void supportService.markRead(id).catch(() => {
        marked.current = null; // try again on the next chance
      });
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [id, lastCustomerMessageId, enabled]);
}
