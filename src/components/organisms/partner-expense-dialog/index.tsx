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
import { FilePicker } from "@/components/molecules/file-picker";
import { FormField } from "@/components/molecules/form-field";
import { MoneyField } from "@/components/molecules/money-field";
import { SelectField } from "@/components/molecules/select-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { toApiError } from "@/helpers/api-error";
import { useSavePartnerExpense } from "@/hooks/api/gestao/partners/usePartnerStatement";
import { useRentals } from "@/hooks/api/gestao/rentals/useRentals";
import type { PartnerContractVehicle } from "@/types/partner";
import type { PartnerExpense } from "@/types/partner-statement";
import { todayInBrasilia } from "@/utils/date";
import { formatCalendarDate } from "@/utils/format";

type Errors = {
  vehicleId?: string;
  rentalId?: string;
  description?: string;
  amount?: string;
  paidAt?: string;
  form?: string;
};

const NO_RENTAL = "none";

/** The rentals of one vehicle (searched by plate, then filtered by id). */
function useVehicleRentals(vehicle: PartnerContractVehicle | undefined) {
  const query = useRentals({ page: 1, pageSize: 50, q: vehicle?.plate ?? "", status: "" });
  if (!vehicle?.plate) return [];
  return (query.data?.items ?? []).filter((r) => r.vehicle.id === vehicle.vehicleId);
}

/**
 * "Lançar despesa": an expense of the PARTNER the company paid outside the
 * system (IPVA paid late, a fine of his). It comes off the payout whose
 * window has the payment day. Tied to a vehicle of the contract and,
 * optionally, to a rental of that vehicle. Also edits one (`expense`).
 */
export function PartnerExpenseDialog({
  contractId,
  vehicles,
  expense,
  trigger,
}: {
  contractId: string;
  vehicles: PartnerContractVehicle[];
  expense?: PartnerExpense;
  trigger: ReactNode;
}) {
  const save = useSavePartnerExpense(contractId);
  const [open, setOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [rentalId, setRentalId] = useState(NO_RENTAL);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [paidAt, setPaidAt] = useState("");
  const [notes, setNotes] = useState("");
  const [receipts, setReceipts] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const vehicle = vehicles.find((v) => v.vehicleId === vehicleId);
  const rentals = useVehicleRentals(open ? vehicle : undefined);

  const onOpenChange = (next: boolean) => {
    if (save.isPending) return;
    setOpen(next);
    if (!next) return;
    setVehicleId(expense?.vehicleId ?? (vehicles.length === 1 ? vehicles[0].vehicleId : ""));
    setRentalId(expense?.rentalId ?? NO_RENTAL);
    setDescription(expense?.description ?? "");
    setAmount(expense?.amount ?? null);
    setPaidAt(expense?.paidAt ?? todayInBrasilia());
    setNotes(expense?.notes ?? "");
    setReceipts([]);
    setErrors({});
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!vehicleId) next.vehicleId = "Escolha o veículo";
    if (!description.trim()) next.description = "Informe a descrição";
    if (!amount || amount <= 0) next.amount = "Informe o valor pago";
    if (!paidAt) next.paidAt = "Informe o dia do pagamento";
    else if (paidAt > todayInBrasilia()) next.paidAt = "A data não pode ser no futuro";
    setErrors(next);
    if (Object.keys(next).length > 0 || !amount) return;
    save.mutate(
      {
        expenseId: expense?.id ?? null,
        input: {
          vehicleId,
          rentalId: rentalId === NO_RENTAL ? null : rentalId,
          description: description.trim(),
          amount,
          paidAt,
          notes: notes.trim() || null,
        },
        receipts,
      },
      {
        onSuccess: () => setOpen(false),
        onError: (error) => {
          const apiError = toApiError(error);
          const fields = apiError.fields ?? {};
          setErrors({
            vehicleId: fields.vehicleId,
            rentalId: fields.rentalId,
            description: fields.description,
            amount: fields.amount,
            paidAt: fields.paidAt,
            form: Object.keys(fields).length ? undefined : apiError.message,
          });
        },
      },
    );
  };

  const rentalOptions = [
    { value: NO_RENTAL, label: "Nenhuma (só o veículo)" },
    ...rentals.map((r) => ({
      value: r.id,
      label: `${r.code} · ${r.customer.name} · ${formatCalendarDate(r.startDate)}${r.endDate ? ` a ${formatCalendarDate(r.endDate)}` : ""}`,
    })),
  ];
  // The saved rental stays selectable while the list loads.
  if (expense?.rentalId && !rentalOptions.some((o) => o.value === expense.rentalId)) {
    rentalOptions.push({ value: expense.rentalId, label: `${expense.rentalCode} · ${expense.customerName}` });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent size="lg">
        <DialogTitle>{expense ? "Editar despesa" : "Lançar despesa do parceiro"}</DialogTitle>
        <DialogDescription>
          Conta do parceiro que a empresa pagou por fora. Sai do repasse do período em que foi paga.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <Row className="gap-y-4">
            <Col span={12} md={6}>
              <SelectField
                label="Veículo"
                value={vehicleId}
                options={vehicles.map((v) => ({
                  value: v.vehicleId,
                  label: [v.label, v.plate].filter(Boolean).join(" · ") || "Veículo",
                }))}
                onChange={(value) => {
                  setVehicleId(value);
                  setRentalId(NO_RENTAL);
                  setErrors({});
                }}
                error={errors.vehicleId}
                disabled={save.isPending}
              />
            </Col>
            <Col span={12} md={6}>
              <SelectField
                label="Locação (opcional)"
                value={rentalId}
                options={rentalOptions}
                onChange={setRentalId}
                error={errors.rentalId}
                disabled={save.isPending || !vehicleId}
              />
            </Col>
            <Col span={12} md={6} lg={3}>
              <FormField
                label="Descrição"
                placeholder="Ex.: IPVA 2026"
                value={description}
                maxLength={200}
                onChange={(event) => {
                  setDescription(event.target.value);
                  setErrors({});
                }}
                error={errors.description}
                disabled={save.isPending}
              />
            </Col>
            <Col span={12} md={6} lg={3}>
              <MoneyField
                label="Valor pago"
                value={amount}
                onChange={(value) => {
                  setAmount(value);
                  setErrors({});
                }}
                error={errors.amount}
              />
            </Col>
            <Col span={12} md={6} lg={3}>
              <DateField
                label="Pago pela empresa em"
                value={paidAt}
                onChange={(value) => {
                  setPaidAt(value);
                  setErrors({});
                }}
                error={errors.paidAt}
              />
            </Col>
            <Col span={12} md={6} lg={3}>
              <FilePicker
                label="Anexar comprovante"
                files={receipts}
                onChange={setReceipts}
                disabled={save.isPending}
              />
            </Col>
            <Col span={12}>
              <TextareaField
                label="Observação (opcional)"
                rows={2}
                className="min-h-16"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={save.isPending}
              />
            </Col>
          </Row>
          {errors.form && <Alert>{errors.form}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={save.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Spinner className="text-primary-foreground" />}
              {expense ? "Salvar" : "Lançar despesa"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
