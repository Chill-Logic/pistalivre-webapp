import { Ban, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/atoms/alert";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/atoms/dialog";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";
import { CheckboxField } from "@/components/molecules/checkbox-field";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { TextareaField } from "@/components/molecules/textarea-field";
import { errorMessage } from "@/helpers/api-error";
import { useLeadActions } from "@/hooks/api/gestao/crm/useLeadActions";
import type { LeadBlockState } from "@/types/crm";
import { formatDate } from "@/utils/format";

/**
 * Block on the public forms, inside the "Ficha técnica": blocks the internet
 * (IP, 90 days) and the browser this lead sent from — optionally those of
 * the leads tied by the same device/internet. The leads stay as history; the
 * blocked visitor still sees "success" and nothing reaches the CRM.
 */
export function LeadBlockPanel({ leadId, block }: { leadId: string; block: LeadBlockState }) {
  const { block: blockLead, unblock } = useLeadActions(leadId);
  const [open, setOpen] = useState(false);
  const [confirmUnblock, setConfirmUnblock] = useState(false);
  const [includeLinked, setIncludeLinked] = useState(block.linkedLeads > 0);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (block.keys === 0 && block.active.length === 0) return null;
  const blocked = block.active.length > 0;

  const submit = () => {
    setError(null);
    blockLead.mutate(
      { includeLinked, reason: reason.trim() || null },
      {
        onSuccess: () => setOpen(false),
        onError: (failure) => setError(errorMessage(failure)),
      },
    );
  };

  return (
    <Box className="space-y-2 rounded-md border px-3 py-3">
      <Box className="flex flex-wrap items-center justify-between gap-2">
        <Box className="flex items-center gap-2">
          {blocked ? (
            <Badge variant="error">Bloqueado no site</Badge>
          ) : (
            <Text size="sm" weight="semibold">
              Bloqueio no site
            </Text>
          )}
        </Box>
        {blocked ? (
          <Button size="sm" variant="outline" onClick={() => setConfirmUnblock(true)}>
            <ShieldCheck className="size-4" aria-hidden />
            Desbloquear
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setError(null);
              setOpen(true);
            }}
          >
            <Ban className="size-4" aria-hidden />
            Bloquear quem enviou
          </Button>
        )}
      </Box>
      {blocked ? (
        <Box className="space-y-1">
          {block.active.map((item) => (
            <Text key={item.id} size="xs" tone="muted" className="break-all">
              {item.kindLabel}: {item.value}
              {item.expiresAt ? ` · até ${formatDate(item.expiresAt)}` : ""}
              {item.reason ? ` · ${item.reason}` : ""}
            </Text>
          ))}
          <Text size="xs" tone="muted">
            Quem está bloqueado vê a mensagem de sucesso, mas nada chega ao CRM.
          </Text>
        </Box>
      ) : (
        <Text size="xs" tone="muted">
          Impede novos envios desta internet e deste navegador pelos formulários do site. O lead
          fica como está.
        </Text>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogTitle>Bloquear quem enviou</DialogTitle>
          <DialogDescription>
            A internet (IP, por 90 dias) e o navegador deste lead deixam de enviar pelos formulários do
            site. Os leads não são apagados nem descartados.
          </DialogDescription>
          <Box className="space-y-4">
            {block.linkedLeads > 0 && (
              <CheckboxField
                label={`Incluir os ${block.linkedLeads} ${block.linkedLeads === 1 ? "lead ligado" : "leads ligados"} pelo mesmo aparelho ou internet`}
                hint="Leads ligados só por telefone ou e-mail ficam de fora: podem ser de uma pessoa real."
                checked={includeLinked}
                onChange={setIncludeLinked}
              />
            )}
            <TextareaField
              label="Motivo (opcional)"
              rows={2}
              maxLength={300}
              placeholder="Ex.: robô testando o formulário"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            {error && <Alert>{error}</Alert>}
          </Box>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={blockLead.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button variant="destructive" onClick={submit} disabled={blockLead.isPending}>
              {blockLead.isPending && <Spinner className="text-primary-foreground" />}
              Bloquear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmUnblock}
        onOpenChange={setConfirmUnblock}
        title="Desbloquear"
        description="Esta internet e este navegador voltam a poder enviar pelos formulários do site. O bloqueio fica no histórico."
        confirmLabel="Desbloquear"
        isPending={unblock.isPending}
        onConfirm={() => unblock.mutate(undefined, { onSuccess: () => setConfirmUnblock(false) })}
      />
    </Box>
  );
}
