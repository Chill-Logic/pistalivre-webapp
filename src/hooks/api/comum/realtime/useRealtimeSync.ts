import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { io } from "socket.io-client";
import { apiOrigin } from "@/config/env";
import {
  REALTIME_EVENTS,
  REALTIME_FLUSH_MS,
  type CacheImpact,
} from "@/constants/realtime";
import { invalidateImpacts } from "@/helpers/cache-impact";
import { useAuthToken } from "@/hooks/auth/useAuthToken";

function isRealtimeEvent(event: string): event is keyof typeof REALTIME_EVENTS {
  return Object.prototype.hasOwnProperty.call(REALTIME_EVENTS, event);
}

/**
 * Keeps the screens live: one Socket.io connection per session (the server
 * puts staff in `staff` and a customer in its own room) and, on each event,
 * the affected caches go stale. Events of a burst are flushed together.
 * Events sent while the socket was down (sleeping laptop, flaky 4G) are lost,
 * so a REconnection marks every cache stale: what is on screen refetches.
 */
export function useRealtimeSync() {
  const token = useAuthToken();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token) return;

    const socket = io(apiOrigin, {
      path: "/socket.io",
      auth: { token },
      transports: ["websocket", "polling"],
    });
    const pending = new Set<CacheImpact>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let connectedBefore = false;

    const flush = () => {
      timer = undefined;
      invalidateImpacts(queryClient, pending);
      pending.clear();
    };

    socket.on("connect", () => {
      // The first connect follows the initial fetches: nothing was missed.
      if (connectedBefore) queryClient.invalidateQueries();
      connectedBefore = true;
    });

    socket.onAny((event: string) => {
      if (!isRealtimeEvent(event)) return;
      pending.add(REALTIME_EVENTS[event]);
      timer ??= setTimeout(flush, REALTIME_FLUSH_MS);
    });

    return () => {
      if (timer) clearTimeout(timer);
      socket.disconnect();
    };
  }, [token, queryClient]);
}
