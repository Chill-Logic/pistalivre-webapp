import { Ban } from "lucide-react";
import { useState, type FormEvent } from "react";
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
import { Text } from "@/components/atoms/text";
import { SegmentedField } from "@/components/molecules/segmented-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { useDiscardLeads } from "@/hooks/api/gestao/crm/useDiscardLeads";
import type { LeadDiscardReason } from "@/types/crm";
import { pluralize } from "@/utils/text";

const REASONS = [
  { value: "INVALID", label: "Inválido" },
  { value: "DUPLICATE", label: "Duplicado" },
];

type LeadDiscardDialogProps = {
  ids: string[];
  /** After discarding (the parent clears the selection). */
  onDone: () => void;
};

/**
 * "Descartar (n)": the picked leads become lost as invalid (spam, test, fake
 * data) or duplicate. They leave the funnel and the conversion by source;
 * nothing is deleted and the trail says who did it.
 */
export function LeadDiscardDialog({ ids, onDone }: LeadDiscardDialogProps) {
  const discard = useDiscardLeads();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<LeadDiscardReason>("INVALID");
  const [note, setNote] = useState("");

  const onOpenChange = (next: boolean) => {
    if (discard.isPending) return;
    setOpen(next);
    if (next) {
      setReason("INVALID");
      setNote("");
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    discard.mutate(
      { ids, reason, note: note.trim() || null },
      {
        onSuccess: () => {
          setOpen(false);
          onDone();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={ids.length === 0}>
          <Ban />
          Descartar ({ids.length})
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <DialogTitle>
          Descartar {pluralize(ids.length, "lead", "leads")}?
        </DialogTitle>
        <DialogDescription>
          Eles viram perdidos com o motivo escolhido e saem do funil e da
          conversão por origem. Nada é apagado; ganhos e perdidos são pulados.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <SegmentedField
            label="Motivo"
            value={reason}
            options={REASONS}
            onChange={(value) => setReason(value as LeadDiscardReason)}
            disabled={discard.isPending}
          />
          <Text size="xs" tone="muted">
            {reason === "INVALID"
              ? "Spam, teste ou dados falsos."
              : "A mesma pessoa já está em outro lead."}
          </Text>
          <TextareaField
            label="Observação (opcional)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={discard.isPending}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={discard.isPending}
              >
                Cancelar
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={discard.isPending}
            >
              {discard.isPending && (
                <Spinner className="text-primary-foreground" />
              )}
              Descartar
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
