import { Eye } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { useViewAsPartner } from "@/hooks/api/gestao/partners/usePartnerStatement";
import { useUserPermissions } from "@/hooks/ui/useUserPermissions";

/**
 * "Ver como o parceiro" (admin only): opens the partner area exactly as the
 * partner sees it, in a new tab, read only and with the drafts too (to check
 * before he signs). The admin's own session is untouched.
 */
export function PartnerViewAsButton({ partnerId }: { partnerId: string }) {
  const { isAdmin } = useUserPermissions();
  const viewAs = useViewAsPartner();
  if (!isAdmin) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={viewAs.isPending}
      onClick={() => viewAs.mutate(partnerId)}
    >
      {viewAs.isPending ? <Spinner /> : <Eye />}
      Ver como o parceiro
    </Button>
  );
}
