import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { CacheImpact } from "@/constants/realtime";
import { invalidateImpacts } from "@/helpers/cache-impact";

/**
 * For mutations: `invalidate("charge")` refreshes exactly what the socket
 * refreshes when the same change comes from elsewhere (`CACHE_IMPACT`).
 */
export function useInvalidateImpact() {
  const queryClient = useQueryClient();
  return useCallback(
    (...impacts: CacheImpact[]) => invalidateImpacts(queryClient, impacts),
    [queryClient],
  );
}
