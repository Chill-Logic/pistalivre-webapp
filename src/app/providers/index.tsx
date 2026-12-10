import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { queryClient } from "./query-client";
import { SidebarProvider } from "./sidebar-provider";
import { Toaster } from "@/components/atoms/toaster";
import { TooltipProvider } from "@/components/atoms/tooltip";
import { PwaUpdatePrompt } from "@/components/organisms/pwa-update-prompt";
import { QueryDevtools } from "@/components/organisms/query-devtools";
import { IS_LANDING_HOST } from "@/constants/routes";
import { useCrossTabSession } from "@/hooks/auth/useCrossTabSession";

/** Hooks that need the query client, mounted once for the whole app. */
function AppEffects() {
  useCrossTabSession();
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AppEffects />
      <TooltipProvider delayDuration={200}>
        <SidebarProvider>{children}</SidebarProvider>
      </TooltipProvider>
      {/* No service worker on the public site's domain: it would answer the
          backend's own addresses there (short links, redirects). */}
      {!IS_LANDING_HOST && <PwaUpdatePrompt />}
      <Toaster />
      <QueryDevtools />
    </QueryClientProvider>
  );
}
