import type { QueryClient } from "@tanstack/react-query";
import { CACHE_IMPACT, type CacheImpact } from "@/constants/realtime";

/** Marks stale every cache the given changes touch, each key once. */
export function invalidateImpacts(
  queryClient: QueryClient,
  impacts: Iterable<CacheImpact>,
) {
  const keys = new Map<string, readonly string[]>();
  for (const impact of impacts) {
    CACHE_IMPACT[impact].forEach((key) => keys.set(key.join("|"), key));
  }
  keys.forEach((queryKey) =>
    queryClient.invalidateQueries({ queryKey: [...queryKey] }),
  );
}
