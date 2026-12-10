import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "@/helpers/api-error";
import { useInvalidateImpact } from "@/hooks/api/comum/realtime/useInvalidateImpact";
import { standaloneChargesService } from "@/services/api/gestao/standalone-charges.service";
import { pluralize } from "@/utils/text";

/** "Sincronizar do Asaas": missed webhooks and NOT_RECORDED charges. */
export function useFinanceSync() {
  const invalidate = useInvalidateImpact();
  return useMutation({
    mutationFn: standaloneChargesService.sync,
    onSuccess: ({ imported, updated }) => {
      invalidate("charge");
      toast.success(
        imported + updated === 0
          ? "Tudo em dia com o Asaas"
          : `Sincronizado: ${pluralize(imported, "cobrança nova", "cobranças novas")}, ${pluralize(updated, "atualizada", "atualizadas")}`,
      );
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
