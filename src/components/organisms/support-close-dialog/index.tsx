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
import { TextareaField } from "@/components/molecules/textarea-field";
import { isSupportTakenError } from "@/helpers/support";
import { errorMessage } from "@/helpers/api-error";
import { useCloseSupportTicket } from "@/hooks/api/gestao/support/useSupport";

type SupportCloseDialogProps = {
  ticketId: string;
  contactName: string;
  protocol: string;
};

/**
 * "Encerrar atendimento" with an optional note (stays on the ticket for the
 * team). The customer's next message opens a new protocol.
 */
export function SupportCloseDialog({ ticketId, contactName, protocol }: SupportCloseDialogProps) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const close = useCloseSupportTicket(ticketId);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setNote("");
    setError(null);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    close.mutate(note.trim() || null, {
      onSuccess: () => setOpen(false),
      onError: (failure) => {
        // Taken by someone else: the hook already said so and the panel closes.
        if (isSupportTakenError(failure)) return setOpen(false);
        setError(errorMessage(failure));
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <CheckCircle2 />
          Encerrar atendimento
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <DialogTitle>Encerrar atendimento</DialogTitle>
        <DialogDescription>
          Protocolo {protocol} de {contactName}. Se o cliente escrever de novo, abre um
          novo protocolo.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextareaField
            label="Observação (opcional)"
            placeholder="Ex.: dúvida sobre o vencimento resolvida, cliente pagou o pix"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={close.isPending}
          />
          {error && <Alert>{error}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={close.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={close.isPending}>
              {close.isPending && <Spinner className="text-primary-foreground" />}
              Encerrar atendimento
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
