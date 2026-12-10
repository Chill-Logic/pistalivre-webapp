import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouteError } from "react-router-dom";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Heading } from "@/components/atoms/heading";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";
import {
  canReloadForChunk,
  isChunkLoadError,
  reloadForChunk,
} from "@/helpers/chunk-reload";

/**
 * Root `errorElement`. A page chunk that failed to load (a new version was
 * published while the tab was open) reloads by itself, once per minute at
 * most; anything else, or a second failure, shows a friendly screen.
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const [reloading, setReloading] = useState(
    () => isChunkLoadError(error) && canReloadForChunk(),
  );

  useEffect(() => {
    if (reloading && !reloadForChunk()) setReloading(false);
  }, [reloading]);

  if (reloading) {
    return (
      <Box className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </Box>
    );
  }

  return (
    <Box
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <Heading variant="title">Não foi possível abrir esta tela</Heading>
      <Text tone="muted">
        Pode ser uma versão nova do sistema ou uma falha de conexão. Recarregue
        a página para tentar de novo.
      </Text>
      <Button onClick={() => window.location.reload()}>
        <RefreshCw aria-hidden />
        Recarregar
      </Button>
    </Box>
  );
}
