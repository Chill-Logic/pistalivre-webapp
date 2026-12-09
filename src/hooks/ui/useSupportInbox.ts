import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { SUPPORT_PARAMS, SUPPORT_PERIODS, SUPPORT_TABS } from "@/constants/support";
import type { SupportMetricsPeriod, SupportStatusFilter } from "@/types/support";

const isTab = (value: string): value is Exclude<SupportStatusFilter, "open"> =>
  SUPPORT_TABS.some((tab) => tab.value === value);
const isPeriod = (value: string): value is SupportMetricsPeriod =>
  SUPPORT_PERIODS.some((period) => period.value === value);

/**
 * The inbox's state in the URL: `?id=` (the open conversation — the link of
 * the notices and the bell), `?situacao=`, `?q=` and `?periodo=`. Opening a
 * conversation pushes history (the phone's back returns to the list);
 * filters replace it.
 */
export function useSupportInbox() {
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get(SUPPORT_PARAMS.status) ?? "";
  const rawPeriod = params.get(SUPPORT_PARAMS.period) ?? "";

  const update = useCallback(
    (changes: Record<string, string | null>, push = false) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(changes).forEach(([key, value]) =>
            value ? next.set(key, value) : next.delete(key),
          );
          return next;
        },
        { replace: !push },
      ),
    [setParams],
  );

  const actions = useMemo(
    () => ({
      open: (id: string) => update({ [SUPPORT_PARAMS.ticket]: id }, true),
      close: () => update({ [SUPPORT_PARAMS.ticket]: null }),
      setStatus: (value: SupportStatusFilter) => update({ [SUPPORT_PARAMS.status]: value }),
      setQuery: (value: string) => update({ [SUPPORT_PARAMS.query]: value }),
      setPeriod: (value: SupportMetricsPeriod) =>
        update({ [SUPPORT_PARAMS.period]: value === "today" ? null : value }),
    }),
    [update],
  );

  return {
    ...actions,
    ticketId: params.get(SUPPORT_PARAMS.ticket) || null,
    /** null = not chosen: the page picks "Aguardando a equipe" when there is any. */
    status: isTab(rawStatus) ? rawStatus : null,
    query: params.get(SUPPORT_PARAMS.query) ?? "",
    period: isPeriod(rawPeriod) ? rawPeriod : ("today" as SupportMetricsPeriod),
    /** The `?…` that opens a conversation, keeping the filters. */
    hrefFor: (id: string) => {
      const next = new URLSearchParams(params);
      next.set(SUPPORT_PARAMS.ticket, id);
      return `?${next.toString()}`;
    },
  };
}
