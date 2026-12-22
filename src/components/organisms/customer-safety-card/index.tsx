import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Alert } from "@/components/atoms/alert";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { Text } from "@/components/atoms/text";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { queryKeys } from "@/constants/query-keys";
import { routeTo } from "@/constants/routes";
import { errorMessage } from "@/helpers/api-error";
import { useUserPermissions } from "@/hooks/ui/useUserPermissions";
import { customersService } from "@/services/api/gestao/customers.service";
import type { CustomerSafety } from "@/types/customer";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * "Acesso e segurança" on the customer's page: the "Suspeito" mark (came from a
 * suspect lead through the site), the files in quarantine (hidden from every
 * screen, they may be malicious) with "Confiar" for the admin, and the portal
 * access — only with a rental, and suspendable by the team.
 */
export function CustomerSafetyCard({ customerId, safety }: { customerId: string; safety: CustomerSafety }) {
  const queryClient = useQueryClient();
  const { isAdmin } = useUserPermissions();
  const [confirm, setConfirm] = useState<"trust" | "block" | "unblock" | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.customers.all });

  const trust = useMutation({
    mutationFn: () => customersService.trust(customerId),
    onSuccess: async ({ released }) => {
      await refresh();
      setConfirm(null);
      toast.success(released > 0 ? `Cliente liberado: ${plural(released, "arquivo voltou", "arquivos voltaram")}` : "Cliente liberado");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const portal = useMutation({
    mutationFn: (blocked: boolean) => customersService.setPortalBlocked(customerId, blocked),
    onSuccess: async (_data, blocked) => {
      await refresh();
      setConfirm(null);
      toast.success(blocked ? "Acesso ao portal suspenso" : "Acesso ao portal reativado");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const { suspect, quarantinedFiles, portal: access } = safety;
  const portalLabel = access.blocked
    ? "Suspenso pela equipe"
    : access.hasRental
      ? "Liberado"
      : "Fechado até ter uma locação";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Acesso e segurança</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {(suspect || quarantinedFiles > 0) && (
          <Alert variant={suspect ? "error" : "warning"}>
            <Box className="space-y-2">
              <Text size="sm" weight="semibold">
                {suspect ? "Cliente suspeito" : "Arquivos em quarentena"}
              </Text>
              <Text size="sm">
                {suspect
                  ? `Veio pelo site de um lead suspeito (${suspect.reason ?? "nota de suspeito"}). `
                  : "Arquivos enviados pelo site por um lead suspeito. "}
                {quarantinedFiles > 0 &&
                  `${plural(quarantinedFiles, "arquivo está oculto", "arquivos estão ocultos")} de todas as telas porque pode${quarantinedFiles === 1 ? "" : "m"} ser malicioso${quarantinedFiles === 1 ? "" : "s"}.`}
              </Text>
              <Box className="flex flex-wrap gap-2">
                {suspect?.leadId && (
                  <Button asChild size="sm" variant="outline">
                    <Link to={routeTo.lead(suspect.leadId)}>Ver o lead</Link>
                  </Button>
                )}
                {isAdmin && (
                  <Button size="sm" variant="outline" onClick={() => setConfirm("trust")}>
                    Confiar neste cliente
                  </Button>
                )}
              </Box>
            </Box>
          </Alert>
        )}

        <Box className="flex flex-wrap items-center justify-between gap-2">
          <Box className="space-y-1">
            <Text size="sm" weight="semibold">
              Portal do cliente
            </Text>
            <Box className="flex items-center gap-2">
              <Badge variant={access.allowed ? "success" : access.blocked ? "error" : "neutral"}>{portalLabel}</Badge>
            </Box>
            {access.blocked?.reason && (
              <Text size="xs" tone="muted">
                {access.blocked.reason}
              </Text>
            )}
          </Box>
          {access.blocked ? (
            <Button size="sm" variant="outline" onClick={() => setConfirm("unblock")}>
              Reativar acesso
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setConfirm("block")}>
              Suspender acesso
            </Button>
          )}
        </Box>
        {!access.hasRental && !access.blocked && (
          <Text size="xs" tone="muted">
            O portal só abre para quem tem locação. Quem só se cadastrou pelo site vê o aviso para falar com a gente.
          </Text>
        )}
      </CardContent>

      <ConfirmDialog
        open={confirm === "trust"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Confiar neste cliente"
        description="O selo de suspeito sai e os arquivos em quarentena voltam para todas as telas. Só confirme se você conferiu que o cadastro é de uma pessoa real."
        confirmLabel="Confiar"
        isPending={trust.isPending}
        onConfirm={() => trust.mutate()}
      />
      <ConfirmDialog
        open={confirm === "block"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Suspender acesso ao portal"
        description="A sessão aberta cai na hora e o login passa a dizer que o acesso está suspenso. Nada mais muda no cadastro."
        confirmLabel="Suspender"
        destructive
        isPending={portal.isPending}
        onConfirm={() => portal.mutate(true)}
      />
      <ConfirmDialog
        open={confirm === "unblock"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Reativar acesso ao portal"
        description="O cliente volta a entrar no portal (se tiver locação)."
        confirmLabel="Reativar"
        isPending={portal.isPending}
        onConfirm={() => portal.mutate(false)}
      />
    </Card>
  );
}
