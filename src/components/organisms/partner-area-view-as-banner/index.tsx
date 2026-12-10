import { Eye, LogOut } from "lucide-react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Text } from "@/components/atoms/text";
import { authToken } from "@/helpers/auth-token";
import { useAuthToken } from "@/hooks/auth/useAuthToken";

/**
 * Strip on top while an admin sees the area as the partner ("Ver como o
 * parceiro"): read only, drafts included. "Sair" ends the preview in this
 * tab only (the admin's own session stays) and closes it.
 */
export function PartnerAreaViewAsBanner({ name }: { name: string }) {
  useAuthToken();
  if (!authToken.isViewAs()) return null;
  const leave = () => {
    authToken.clear();
    window.close();
  };
  return (
    <Box
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b bg-warning px-4 py-2 text-warning-foreground md:px-8"
    >
      <Box className="flex min-w-0 items-center gap-2">
        <Eye className="size-4 shrink-0" aria-hidden />
        <Text size="sm">
          Você está vendo a área como {name}. Só leitura; contratos em rascunho
          também aparecem.
        </Text>
      </Box>
      <Button size="sm" variant="outline" onClick={leave}>
        <LogOut />
        Sair da visualização
      </Button>
    </Box>
  );
}
