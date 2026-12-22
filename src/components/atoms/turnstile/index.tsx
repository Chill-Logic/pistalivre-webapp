import { useEffect, useRef } from "react";
import { cn } from "@/utils/cn";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileApi> | null = null;

/** Loads Cloudflare's script once per page. */
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    script.onerror = () => {
      loading = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

type TurnstileProps = {
  siteKey: string;
  /** The token once the visitor passed (null when it expired or failed). */
  onToken: (token: string | null) => void;
  /** Change it to get a NEW token (each one is single-use: reset after a submit). */
  resetSignal?: number;
  className?: string;
};

/**
 * Cloudflare Turnstile — the "não sou robô" check. Invisible for almost
 * everyone (`interaction-only`): it only shows a box when Cloudflare is in
 * doubt. Free, no Google, no image puzzles.
 */
export function Turnstile({ siteKey, onToken, resetSignal = 0, className }: TurnstileProps) {
  const ref = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !ref.current || widget.current) return;
        widget.current = api.render(ref.current, {
          sitekey: siteKey,
          appearance: "interaction-only",
          language: "pt-br",
          theme: "light",
          callback: (token: string) => callback.current(token),
          "expired-callback": () => callback.current(null),
          "error-callback": () => callback.current(null),
          "timeout-callback": () => callback.current(null),
        });
      })
      .catch(() => callback.current(null));
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetSignal === 0 || !widget.current || !window.turnstile) return;
    callback.current(null);
    window.turnstile.reset(widget.current);
  }, [resetSignal]);

  return <div ref={ref} className={cn("flex justify-center empty:hidden", className)} />;
}
