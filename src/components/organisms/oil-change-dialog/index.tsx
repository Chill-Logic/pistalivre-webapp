import { Droplet } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/atoms/alert";
import { Box } from "@/components/atoms/box";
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
import { FormField } from "@/components/molecules/form-field";
import { toApiError } from "@/helpers/api-error";
import { useRegisterOilChange } from "@/hooks/api/cliente/rentals/useRegisterOilChange";
import { todayInBrasilia } from "@/utils/date";

type Errors = {
  mileage?: string;
  odometerPhoto?: string;
  performedAt?: string;
  form?: string;
};

/**
 * "Registrar troca de óleo" (portal, rule "cliente cuida do óleo"): the km
 * and the dashboard photo are required, the day defaults to today and the
 * receipt is optional. It goes into his care history.
 */
export function OilChangeDialog({
  rentalId,
  triggerLabel = "Registrar troca",
  triggerVariant = "default",
}: {
  rentalId: string;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline";
}) {
  const register = useRegisterOilChange(rentalId);
  const [open, setOpen] = useState(false);
  const [mileage, setMileage] = useState("");
  const [odometer, setOdometer] = useState<File[]>([]);
  const [performedAt, setPerformedAt] = useState("");
  const [receipts, setReceipts] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const isPending = register.isPending;

  const onOpenChange = (next: boolean) => {
    if (isPending) return;
    setOpen(next);
    if (!next) return;
    setMileage("");
    setOdometer([]);
    setPerformedAt("");
    setReceipts([]);
    setErrors({});
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!Number(mileage)) next.mileage = "Informe o km que está no painel";
    if (!odometer[0]) next.odometerPhoto = "Envie a foto do painel";
    if (performedAt && performedAt > todayInBrasilia()) {
      next.performedAt = "A data não pode ser no futuro";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    register
      .mutateAsync({
        mileage: Number(mileage),
        odometerPhoto: odometer[0],
        performedAt: performedAt || undefined,
        files: receipts,
      })
      .then(() => setOpen(false))
      .catch((error) => {
        const apiError = toApiError(error);
        const fields = apiError.fields ?? {};
        setErrors({
          mileage: fields.mileage,
          odometerPhoto: fields.odometerPhoto,
          performedAt: fields.performedAt,
          form:
            fields.mileage || fields.odometerPhoto || fields.performedAt
              ? undefined
              : apiError.message,
        });
      });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size="sm">
          <Droplet />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent size="lg">
        <DialogTitle>Registrar troca de óleo</DialogTitle>
        <DialogDescription>
          Trocou o óleo? Registre aqui: fica no histórico de cuidados do veículo. O km e a foto do painel são obrigatórios.
        </DialogDescription>
        <Form onSubmit={submit} noValidate className="space-y-4">
          <Row className="gap-y-4">
            <Col md={6}>
              <FormField
                label="Km no painel"
                inputMode="numeric"
                placeholder="Ex.: 19130"
                value={mileage}
                onChange={(event) => setMileage(event.target.value.replace(/\D/g, "").slice(0, 7))}
                error={errors.mileage}
                disabled={isPending}
              />
            </Col>
            <Col md={6}>
              <DateField
                label="Dia da troca"
                value={performedAt}
                onChange={setPerformedAt}
                error={errors.performedAt}
              />
            </Col>
          </Row>
          <Box className="space-y-1">
            <FilePicker
              label="Foto do painel (hodômetro)"
              accept="image/*"
              multiple={false}
              files={odometer}
              onChange={setOdometer}
              disabled={isPending}
            />
            <Text size="xs" tone={errors.odometerPhoto ? "destructive" : "muted"}>
              {errors.odometerPhoto ?? "Obrigatória: uma foto em que dê para ler o km."}
            </Text>
          </Box>
          <Box className="space-y-1">
            <FilePicker
              label="Nota ou recibo"
              accept="image/*,application/pdf"
              files={receipts}
              onChange={setReceipts}
              disabled={isPending}
            />
            <Text size="xs" tone="muted">
              Opcional. Sem o dia da troca, vale o de hoje.
            </Text>
          </Box>
          {errors.form && <Alert>{errors.form}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending && <Spinner />}
              Registrar
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
