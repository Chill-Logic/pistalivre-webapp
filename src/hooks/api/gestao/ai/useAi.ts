import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/query-keys";
import { errorMessage } from "@/helpers/api-error";
import { usePagedList } from "@/hooks/ui/usePagedList";
import { aiService } from "@/services/api/gestao/ai.service";
import type {
  AiAuditFilters,
  AiChatInput,
  AiChatLiveStep,
  AiPermissions,
} from "@/types/ai";

/** What this person may use with the AI and the apps they authorized. */
export function useAiMe() {
  return useQuery({ queryKey: queryKeys.ai.me(), queryFn: aiService.me });
}

/** The editor's chat shows only with the AI configured and chat tools granted. */
export function useAiChatAvailable() {
  const me = useAiMe();
  return Boolean(me.data?.aiEnabled && me.data.chatTools.length > 0);
}

/** The chat, live: `onStep` hears each tool as it runs. */
export function useAiChat() {
  return useMutation({
    mutationFn: ({
      input,
      onStep,
    }: {
      input: AiChatInput;
      onStep: (step: AiChatLiveStep) => void;
    }) => aiService.chatLive(input, onStep),
  });
}

/**
 * "Confirmar" / "Cancelar" on a write the agent proposed. A confirmed write
 * may have changed the CRM, the customers or the rentals: their lists refetch.
 */
export function useAiChatAction() {
  const queryClient = useQueryClient();
  return {
    confirm: useMutation({
      mutationFn: aiService.confirmAction,
      onSuccess: () =>
        Promise.all(
          [
            queryKeys.crm.all,
            queryKeys.customers.all,
            queryKeys.rentals.all,
          ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        ),
    }),
    cancel: useMutation({ mutationFn: aiService.cancelAction }),
  };
}

/** Revokes an app's authorization (own, or anyone's for the admin). */
export function useRevokeAiGrant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: aiService.revokeGrant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.all });
      toast.success("Acesso revogado");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export function useAiConsent(query: string) {
  return useQuery({
    queryKey: queryKeys.ai.consent(query),
    queryFn: () => aiService.consent(query),
    retry: false,
  });
}

export function useAiPermissions() {
  return useQuery({
    queryKey: queryKeys.ai.permissions(),
    queryFn: aiService.permissions,
  });
}

/** Saving a role or a person: the overview comes back and replaces the cache. */
export function useSaveAiPermissions() {
  const queryClient = useQueryClient();
  const store = (data: AiPermissions) => {
    queryClient.setQueryData(queryKeys.ai.permissions(), data);
    queryClient.invalidateQueries({ queryKey: queryKeys.ai.me() });
  };
  return {
    role: useMutation({
      mutationFn: ({ role, tools }: { role: string; tools: string[] }) =>
        aiService.setRoleTools(role, tools),
      onSuccess: (data) => {
        store(data);
        toast.success("Permissões do papel salvas");
      },
      onError: (error) => toast.error(errorMessage(error)),
    }),
    user: useMutation({
      mutationFn: ({
        userId,
        allow,
        deny,
      }: {
        userId: string;
        allow: string[];
        deny: string[];
      }) => aiService.setUserOverrides(userId, { allow, deny }),
      onSuccess: (data) => {
        store(data);
        toast.success("Permissões da pessoa salvas");
      },
      onError: (error) => toast.error(errorMessage(error)),
    }),
  };
}

export function useAiClients() {
  return useQuery({
    queryKey: queryKeys.ai.clients(),
    queryFn: aiService.clients,
  });
}

export function useBlockAiClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, blocked }: { id: string; blocked: boolean }) =>
      aiService.setClientBlocked(id, blocked),
    onSuccess: (items, { blocked }) => {
      queryClient.setQueryData(queryKeys.ai.clients(), items);
      toast.success(
        blocked ? "Aplicativo bloqueado" : "Aplicativo desbloqueado",
      );
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** Creates a service app (WhatsApp bot); the token is shown once by the caller. */
export function useCreateServiceClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => aiService.createServiceClient(name),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.clients() }),
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** New token for a service app (the old one stops at once). */
export function useRotateServiceSecret() {
  return useMutation({
    mutationFn: (id: string) => aiService.rotateServiceSecret(id),
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** Lacunas: unanswered questions by reason and the refused tools, in a period. */
export function useAiGaps(de: string, ate: string, status = "open") {
  const query = useQuery({
    queryKey: queryKeys.ai.gaps(de, ate, status),
    queryFn: () => aiService.gaps({ de, ate, status }),
    placeholderData: keepPreviousData,
  });
  return { ...query, isRefreshing: query.isFetching && !query.isPending };
}

/** Resolve (with an optional note) or reopen a gap; the lists refresh. */
export function useSetGapResolved() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolved, note }: { id: string; resolved: boolean; note?: string | null }) =>
      resolved ? aiService.resolveGap(id, note ?? null) : aiService.reopenGap(id),
    onSuccess: (_, { resolved }) => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.ai.all, "gaps"] });
      toast.success(resolved ? "Lacuna resolvida" : "Lacuna reaberta");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** The audit: pages on the desktop, 10 by 10 on the phone. */
export function useAiAudit(filters: AiAuditFilters, isDesktop: boolean) {
  return usePagedList({
    baseKey: queryKeys.ai.audit(),
    filters,
    fetch: (current) => aiService.audit(current),
    isDesktop,
  });
}

export function useAiAuditEntry(id: string | null) {
  return useQuery({
    queryKey: queryKeys.ai.auditEntry(id ?? ""),
    queryFn: () => aiService.auditEntry(id ?? ""),
    enabled: Boolean(id),
  });
}
