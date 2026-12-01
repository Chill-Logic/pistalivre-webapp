import { Check, RotateCcw } from "lucide-react";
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
import { TextareaField } from "@/components/molecules/textarea-field";
import { useSetGapResolved } from "@/hooks/api/gestao/ai/useAi";
import type { AiGapItem } from "@/types/ai";

/**
 * "Resolver" (with an optional note on how) for an open gap, "Reabrir" for a
 * resolved one. Clicks don't reach the row (it opens the detail).
 */
export function AiGapResolveButton({ gap }: { gap: AiGapItem }) {
  const mutation = useSetGapResolved();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  if (gap.resolution) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={mutation.isPending}
        onClick={(event) => {
          event.stopPropagation();
          mutation.mutate({ id: gap.id, resolved: false });
        }}
      >
        <RotateCcw />
        Reabrir
      </Button>
    );
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate(
      { id: gap.id, resolved: true, note: note.trim() || null },
      { onSuccess: () => setOpen(false) },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending) return;
        setOpen(next);
        if (next) setNote("");
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={(event) => event.stopPropagation()}
        >
          <Check />
          Resolver
        </Button>
      </DialogTrigger>
      <DialogContent size="sm" onClick={(event) => event.stopPropagation()}>
        <DialogTitle>Resolver lacuna</DialogTitle>
        <DialogDescription>{gap.question || "—"}</DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextareaField
            label="Como foi resolvida (opcional)"
            placeholder="Ex.: feito na 1.64.0"
            rows={2}
            className="min-h-16"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={mutation.isPending}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={mutation.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Spinner className="text-primary-foreground" />}
              Resolver
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
