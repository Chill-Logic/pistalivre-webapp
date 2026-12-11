import { CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/atoms/alert";
import { Button } from "@/components/atoms/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog";
import { Form } from "@/components/atoms/form";
import { Spinner } from "@/components/atoms/spinner";
import { SwitchField } from "@/components/molecules/switch-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { isSupportTakenError } from "@/helpers/support";
import { errorMessage } from "@/helpers/api-error";
import { useCloseSupportTicket } from "@/hooks/api/gestao/support/useSupport";

type SupportCloseDialogProps = {
  ticketId: string;
  contactName: string;
  protocol: string;
  /** Outline next to "Assumir" (the Livrinho has it); solid when it's yours. */
  variant?: "default" | "outline";
};

/**
 * "Encerrar atendimento" with an optional note (stays on the ticket for the
 * team) and the goodbye the Livrinho sends (on by default). The customer's next message opens a new protocol.
 */
export function SupportCloseDialog({
  ticketId,
  contactName,
  protocol,
  variant = "default",
}: SupportCloseDialogProps) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [farewell, setFarewell] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const close = useCloseSupportTicket(ticketId);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setNote("");
    setFarewell(true);
    setError(null);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    close.mutate(
      { note: note.trim() || null, farewell },
      {
        onSuccess: () => setOpen(false),
        onError: (failure) => {
          // Taken by someone else: the hook already said so and the panel closes.
          if (isSupportTakenError(failure)) return setOpen(false);
          setError(errorMessage(failure));
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant={variant}>
          <CheckCircle2 />
          Encerrar atendimento
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <DialogTitle>Encerrar atendimento</DialogTitle>
        <DialogDescription>
          Protocolo {protocol} de {contactName}. Se o cliente escrever de novo,
          abre um novo protocolo.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextareaField
            label="Observação (opcional)"
            placeholder="Ex.: dúvida sobre o vencimento resolvida, cliente pagou o pix"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={close.isPending}
          />
          <SwitchField
            label="Enviar despedida ao cliente"
            hint="O Livrinho agradece a conversa e diz que é só chamar por aqui."
            checked={farewell}
            onChange={setFarewell}
            disabled={close.isPending}
          />
          {error && <Alert>{error}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={close.isPending}
              >
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={close.isPending}>
              {close.isPending && (
                <Spinner className="text-primary-foreground" />
              )}
              Encerrar atendimento
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
