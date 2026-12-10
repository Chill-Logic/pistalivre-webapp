import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { queryKeys } from "@/constants/query-keys";
import { authToken } from "@/helpers/auth-token";
import { sessionService } from "@/services/api/comum/session.service";
import type { AuthUser } from "@/types/auth";

/**
 * Keeps every open tab on the same session. The token lives in memory per
 * tab, so without this a logout or account switch in one tab never reached
 * the others (they kept calling the API with a dead or someone else's token).
 * - logout elsewhere → this tab drops its token and cache: the guard sends it
 *   to the login;
 * - login elsewhere (this tab had no session) → this tab adopts it;
 * - a different token elsewhere → if it belongs to another person, reload
 *   (nothing of the previous account stays on screen); same person (a new
 *   token after changing the password) → just adopt it.
 */
export function useCrossTabSession() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      // key null = the whole storage was cleared.
      if (event.key !== null && event.key !== authToken.storageKey) return;
      const next = event.key === null ? null : event.newValue;
      const previous = authToken.get();
      if (next === previous) return;

      if (next === null) {
        authToken.adopt(null);
        queryClient.clear();
        return;
      }
      const before = queryClient.getQueryData<AuthUser>(queryKeys.auth.me());
      authToken.adopt(next);
      if (!previous || !before) {
        // No user on screen yet: just ask again who owns the token.
        void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
        return;
      }
      sessionService
        .me()
        .then((user) => {
          if (user.kind !== before.kind || user.id !== before.id) {
            window.location.reload();
            return;
          }
          queryClient.setQueryData(queryKeys.auth.me(), user);
        })
        // Can't tell who it is: reload rather than risk mixing accounts.
        .catch(() => window.location.reload());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [queryClient]);
}
