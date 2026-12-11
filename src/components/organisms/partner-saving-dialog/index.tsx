import { useState, type FormEvent, type ReactNode } from "react";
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
import { Col, Row } from "@/components/atoms/grid";
import { Spinner } from "@/components/atoms/spinner";
import { DateField } from "@/components/molecules/date-field";
import { MoneyField } from "@/components/molecules/money-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { toApiError } from "@/helpers/api-error";
import { useCreatePartnerSaving } from "@/hooks/api/gestao/partners/usePartnerStatement";
import { todayInBrasilia } from "@/utils/date";

type Errors = { amount?: string; savedAt?: string; form?: string };

/**
 * "Separar": records money of the partner moved out of the company's cash
 * (to an account or box) — the transfer itself happens outside the system.
 * The amount comes filled with what is left to set apart.
 */
export function PartnerSavingDialog({
  contractId,
  suggested,
  trigger,
}: {
  contractId: string;
  suggested: number;
  trigger: ReactNode;
}) {
  const create = useCreatePartnerSaving(contractId);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const onOpenChange = (next: boolean) => {
    if (create.isPending) return;
    setOpen(next);
    if (!next) return;
    setAmount(suggested > 0 ? suggested : null);
    setSavedAt(todayInBrasilia());
    setNotes("");
    setErrors({});
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!amount || amount <= 0) next.amount = "Informe o valor separado";
    if (!savedAt) next.savedAt = "Informe o dia";
    else if (savedAt > todayInBrasilia()) next.savedAt = "A data não pode ser no futuro";
    setErrors(next);
    if (Object.keys(next).length > 0 || !amount) return;
    create.mutate(
      { amount, savedAt, notes: notes.trim() || null },
      {
        onSuccess: () => setOpen(false),
        onError: (error) => {
          const apiError = toApiError(error);
          const fields = apiError.fields ?? {};
          setErrors({
            amount: fields.amount,
            savedAt: fields.savedAt,
            form: Object.keys(fields).length ? undefined : apiError.message,
          });
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent size="sm">
        <DialogTitle>Separar dinheiro do parceiro</DialogTitle>
        <DialogDescription>
          Registre o que você passou para a caixinha. A transferência é por fora.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <Row className="gap-y-4">
            <Col span={12} md={6}>
              <MoneyField
                label="Valor separado"
                value={amount}
                onChange={(value) => {
                  setAmount(value);
                  setErrors({});
                }}
                error={errors.amount}
              />
            </Col>
            <Col span={12} md={6}>
              <DateField
                label="Separado em"
                value={savedAt}
                onChange={(value) => {
                  setSavedAt(value);
                  setErrors({});
                }}
                error={errors.savedAt}
              />
            </Col>
            <Col span={12}>
              <TextareaField
                label="Observação (opcional)"
                rows={2}
                className="min-h-16"
                placeholder="Ex.: caixinha no Inter"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={create.isPending}
              />
            </Col>
          </Row>
          {errors.form && <Alert>{errors.form}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={create.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && <Spinner className="text-primary-foreground" />}
              Registrar
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
