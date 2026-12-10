import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/query-keys";
import { toApiError } from "@/helpers/api-error";
import { useAuthToken } from "@/hooks/auth/useAuthToken";
import { sessionService } from "@/services/api/comum/session.service";

/** While the server can't be reached, ask again every few seconds. */
const UNREACHABLE_RETRY_MS = 5_000;

/**
 * Logged-in user. Only runs when there is a token to validate. Network
 * blips and 5xx are retried (the app's default policy) and, once they give
 * up, polled again until the server answers: only a 401 ends the session
 * (the HTTP client drops the token).
 */
export function useMe() {
  const token = useAuthToken();
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: sessionService.me,
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
    refetchInterval: (query) =>
      query.state.status === "error" &&
      toApiError(query.state.error).status !== 401
        ? UNREACHABLE_RETRY_MS
        : false,
  });
}
