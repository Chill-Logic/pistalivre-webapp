import { toApiError } from "@/helpers/api-error";
import { useAuthToken } from "@/hooks/auth/useAuthToken";
import { useMe } from "@/hooks/api/comum/session/useMe";
import type { AuthUser } from "@/types/auth";

export type Session =
  | { status: "loading"; user: null }
  | { status: "anonymous"; user: null }
  /**
   * There is a token but the server could not confirm it (offline, 5xx):
   * not a logout. `useMe` keeps asking; `retry` asks right away.
   */
  | { status: "unreachable"; user: null; retry: () => void; retrying: boolean }
  | { status: "authenticated"; user: AuthUser };

/** Single answer to "who is using the app?", for guards and the shell. */
export function useSession(): Session {
  const token = useAuthToken();
  const me = useMe();

  if (!token) return { status: "anonymous", user: null };
  // A failed background refetch keeps the user: nothing on screen is lost.
  if (me.data) return { status: "authenticated", user: me.data };
  if (me.isError) {
    // Only 401 logs out (the HTTP client already dropped the token); 403 and
    // everything else keep the session waiting for the server.
    if (toApiError(me.error).status === 401) {
      return { status: "anonymous", user: null };
    }
    return {
      status: "unreachable",
      user: null,
      retry: () => void me.refetch(),
      retrying: me.isFetching,
    };
  }
  return { status: "loading", user: null };
}
