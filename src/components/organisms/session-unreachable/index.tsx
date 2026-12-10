import { WifiOff } from "lucide-react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Heading } from "@/components/atoms/heading";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";

type SessionUnreachableProps = {
  retry: () => void;
  retrying: boolean;
};

/**
 * The session exists but the server didn't answer (offline, 5xx): not a
 * logout. It keeps trying on its own; the button asks right away.
 */
export function SessionUnreachable({ retry, retrying }: SessionUnreachableProps) {
  return (
    <Box
      role="status"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <WifiOff className="size-10 text-muted-foreground" aria-hidden />
      <Heading variant="title">Sem conexão com o servidor</Heading>
      <Text tone="muted">
        Sua sessão continua guardada. Estamos tentando de novo a cada poucos
        segundos.
      </Text>
      <Button variant="outline" onClick={retry} disabled={retrying}>
        {retrying && <Spinner />}
        {retrying ? "Tentando…" : "Tentar agora"}
      </Button>
    </Box>
  );
}
