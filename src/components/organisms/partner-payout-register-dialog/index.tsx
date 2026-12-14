import { HandCoins } from "lucide-react";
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
import { Col, Row } from "@/components/atoms/grid";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";
import { DateField } from "@/components/molecules/date-field";
import { FilePicker } from "@/components/molecules/file-picker";
import { MoneyField } from "@/components/molecules/money-field";
import { SelectField } from "@/components/molecules/select-field";
import { SwitchField } from "@/components/molecules/switch-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { toApiError } from "@/helpers/api-error";
import { useRegisterPartnerPayout } from "@/hooks/api/gestao/partners/usePartnerStatement";
import type { PartnerAccount } from "@/types/partner-statement";
import { todayInBrasilia } from "@/utils/date";
import { formatCurrency } from "@/utils/format";

type Errors = { month?: string; amount?: string; paidAt?: string; form?: string };

/** Open (or partly paid) ended months up to `key`, oldest first. */
function openUpTo(account: PartnerAccount, key: string) {
  return account.months
    .filter((m) => m.key <= key && (m.status === "OPEN" || m.status === "PARTIAL"))
    .reverse();
}

/**
 * "Registrar repasse pago": the payout the company paid OUTSIDE the system
 * (the system never pays). The value pays the open months oldest first, and
 * the ended months up to the reference CLOSE (their statement stops
 * changing). The receipt goes with it, and "Avisar no WhatsApp" (on by
 * default) sends the partner the value, the receipts and the statement PDF.
 */
export function PartnerPayoutRegisterDialog({
  contractId,
  account,
  defaultMonth,
}: {
  contractId: string;
  account: PartnerAccount;
  /** The month on screen, when it is an ended one. */
  defaultMonth: string | null;
}) {
  const register = useRegisterPartnerPayout(contractId);
  const ended = account.months.filter((m) => m.status !== "RUNNING");
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [paidAt, setPaidAt] = useState("");
  const [notes, setNotes] = useState("");
  const [receipts, setReceipts] = useState<File[]>([]);
  const [notify, setNotify] = useState(true);
  const [errors, setErrors] = useState<Errors>({});

  const openMonths = month ? openUpTo(account, month) : [];
  const suggested =
    Math.round(openMonths.reduce((sum, m) => sum + m.missing, 0) * 100) / 100;

  const pickMonth = (key: string) => {
    setMonth(key);
    const due = openUpTo(account, key).reduce((sum, m) => sum + m.missing, 0);
    setAmount(due > 0 ? Math.round(due * 100) / 100 : null);
    setErrors({});
  };

  const onOpenChange = (next: boolean) => {
    if (register.isPending) return;
    setOpen(next);
    if (!next) return;
    const first = account.firstOpenMonth
      ? `${account.firstOpenMonth.year}-${String(account.firstOpenMonth.month).padStart(2, "0")}`
      : null;
    const initial =
      (defaultMonth && ended.some((m) => m.key === defaultMonth) && defaultMonth) ||
      first ||
      ended[0]?.key ||
      "";
    pickMonth(initial);
    setPaidAt(todayInBrasilia());
    setNotes("");
    setReceipts([]);
    setNotify(true);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!month) next.month = "Escolha o mês";
    if (!amount || amount <= 0) next.amount = "Informe o valor pago";
    if (!paidAt) next.paidAt = "Informe o dia do pagamento";
    else if (paidAt > todayInBrasilia()) next.paidAt = "A data não pode ser no futuro";
    setErrors(next);
    if (Object.keys(next).length > 0 || !amount) return;
    register.mutate(
      { input: { month, amount, paidAt, notes: notes.trim() || null }, receipts, notify },
      {
        onSuccess: () => setOpen(false),
        onError: (error) => {
          const apiError = toApiError(error);
          const fields = apiError.fields ?? {};
          setErrors({
            month: fields.month,
            amount: fields.amount,
            paidAt: fields.paidAt,
            form:
              fields.month || fields.amount || fields.paidAt
                ? undefined
                : apiError.message,
          });
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={ended.length === 0}>
          <HandCoins />
          Registrar repasse pago
        </Button>
      </DialogTrigger>
      <DialogContent size="lg">
        <DialogTitle>Registrar repasse pago</DialogTitle>
        <DialogDescription>
          Pago por fora. Fecha os meses até o de referência.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <Row className="gap-y-4">
            <Col span={12} md={6} lg={3}>
              <SelectField
                label="Referente a"
                value={month}
                options={ended.map((m) => ({
                  value: m.key,
                  label: m.label,
                }))}
                onChange={pickMonth}
                error={errors.month}
                disabled={register.isPending}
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
                label="Dia do pagamento"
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
                disabled={register.isPending}
              />
            </Col>
            <Col span={12}>
              <TextareaField
                label="Observação (opcional)"
                rows={2}
                className="min-h-16"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={register.isPending}
              />
            </Col>
            <Col span={12}>
              <SwitchField
                label="Avisar no WhatsApp"
                hint="O parceiro recebe o valor, os comprovantes e o extrato em PDF."
                checked={notify}
                onChange={setNotify}
                disabled={register.isPending}
              />
            </Col>
            <Col span={12}>
              <Text size="sm" tone="muted">
                {openMonths.length === 0
                  ? "Nada em aberto até este mês: o valor vira crédito."
                  : `Em aberto até este mês: ${openMonths
                      .map((m) => `${m.label} (${formatCurrency(m.missing)})`)
                      .join(", ")} · total ${formatCurrency(suggested)}`}
              </Text>
            </Col>
          </Row>
          {errors.form && <Alert>{errors.form}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={register.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={register.isPending}>
              {register.isPending && <Spinner className="text-primary-foreground" />}
              Registrar repasse
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
