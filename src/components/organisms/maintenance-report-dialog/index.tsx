import { Wrench } from "lucide-react";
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
import { MoneyField } from "@/components/molecules/money-field";
import { SelectField } from "@/components/molecules/select-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { toApiError } from "@/helpers/api-error";
import { usePortalMaintenanceRequests } from "@/hooks/api/cliente/rentals/usePortalMaintenanceRequests";
import { useReportMaintenance } from "@/hooks/api/cliente/rentals/useReportMaintenance";
import { todayInBrasilia } from "@/utils/date";

/** Radix Select reserves "": "not a request" travels as this sentinel. */
const NO_REQUEST = "__none__";

type Errors = {
  description?: string;
  cost?: string;
  performedAt?: string;
  files?: string;
  mileage?: string;
  odometerPhoto?: string;
  form?: string;
};

/**
 * A service the renter paid on the rented vehicle: what was done, how much,
 * when, and the receipt (required: a maintenance without proof cannot be
 * paid back). After saving, the row offers "Pedir reembolso".
 */
export function MaintenanceReportDialog({ rentalId }: { rentalId: string }) {
  const report = useReportMaintenance(rentalId);
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState<number | null>(null);
  const [performedAt, setPerformedAt] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  // His open requests: "esta manutenção resolve o seu pedido?" closes it.
  const requests = usePortalMaintenanceRequests(rentalId);
  const openRequests = (requests.data ?? []).filter((r) => r.status === "OPEN");
  const [requestId, setRequestId] = useState(NO_REQUEST);
  const [mileage, setMileage] = useState("");
  const [odometer, setOdometer] = useState<File[]>([]);
  // A request already has the km and the photo (they are copied in).
  const fromRequest = requestId !== NO_REQUEST;
  const [errors, setErrors] = useState<Errors>({});

  const onOpenChange = (next: boolean) => {
    if (report.isPending) return;
    setOpen(next);
    if (!next) return;
    setDescription("");
    setCost(null);
    setPerformedAt(todayInBrasilia());
    setFiles([]);
    setMileage("");
    setOdometer([]);
    setErrors({});
    // One open request: it is most likely what he just paid for.
    setRequestId(openRequests.length === 1 ? openRequests[0].id : NO_REQUEST);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!description.trim()) next.description = "Conte o que foi feito";
    if (!cost || cost <= 0) next.cost = "Informe o valor pago";
    if (performedAt && performedAt > todayInBrasilia()) {
      next.performedAt = "A data não pode ser no futuro";
    }
    if (files.length === 0) next.files = "Anexe a nota fiscal ou o recibo";
    if (!fromRequest && !Number(mileage))
      next.mileage = "Informe o km que está no painel";
    if (!fromRequest && !odometer[0])
      next.odometerPhoto = "Envie a foto do painel";
    setErrors(next);
    if (Object.keys(next).length || !cost) return;

    report.mutate(
      {
        description: description.trim(),
        cost,
        performedAt: performedAt || undefined,
        files,
        maintenanceRequestId: fromRequest ? requestId : undefined,
        mileage: fromRequest ? undefined : Number(mileage),
        odometerPhoto: fromRequest ? undefined : odometer[0],
      },
      {
        onSuccess: () => setOpen(false),
        onError: (error) => {
          const apiError = toApiError(error);
          const fields = apiError.fields ?? {};
          const placed =
            fields.description ||
            fields.cost ||
            fields.performedAt ||
            fields.files ||
            fields.mileage ||
            fields.odometerPhoto;
          setErrors({
            description: fields.description,
            cost: fields.cost,
            performedAt: fields.performedAt,
            files: fields.files,
            mileage: fields.mileage,
            odometerPhoto: fields.odometerPhoto,
            form: placed ? undefined : apiError.message,
          });
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Wrench />
          Registrar
        </Button>
      </DialogTrigger>
      <DialogContent size="lg">
        <DialogTitle>Registrar manutenção</DialogTitle>
        <DialogDescription>
          Pagou um serviço no veículo do seu bolso? Registre com a nota ou
          o recibo. O comprovante de pagamento vai no pedido de reembolso.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextareaField
            label="O que foi feito"
            placeholder="Ex.: troca de óleo e filtro na oficina X"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setErrors((current) => ({ ...current, description: undefined }));
            }}
            error={errors.description}
            disabled={report.isPending}
          />
          <MoneyField
            label="Valor pago"
            value={cost}
            onChange={(value) => {
              setCost(value);
              setErrors((current) => ({ ...current, cost: undefined }));
            }}
            error={errors.cost}
          />
          <DateField
            label="Data"
            value={performedAt}
            onChange={setPerformedAt}
            error={errors.performedAt}
          />
          {openRequests.length > 0 && (
            <SelectField
              label="Esta manutenção resolve o seu pedido?"
              value={requestId}
              onChange={setRequestId}
              options={[
                ...openRequests.map((r) => ({
                  value: r.id,
                  label: `Sim: ${r.description.length > 60 ? `${r.description.slice(0, 59)}…` : r.description}`,
                })),
                { value: NO_REQUEST, label: "Não, é outra coisa" },
              ]}
              disabled={report.isPending}
            />
          )}
          {!fromRequest && (
            <Row className="gap-y-4">
              <Col md={4}>
                <FormField
                  label="Km no painel"
                  inputMode="numeric"
                  placeholder="Ex.: 19130"
                  value={mileage}
                  onChange={(event) => {
                    setMileage(
                      event.target.value.replace(/\D/g, "").slice(0, 7),
                    );
                    setErrors((current) => ({
                      ...current,
                      mileage: undefined,
                    }));
                  }}
                  error={errors.mileage}
                  disabled={report.isPending}
                />
              </Col>
              <Col md={8} className="space-y-1">
                <FilePicker
                  label="Foto do painel (hodômetro)"
                  accept="image/*"
                  multiple={false}
                  files={odometer}
                  onChange={(next) => {
                    setOdometer(next);
                    setErrors((current) => ({
                      ...current,
                      odometerPhoto: undefined,
                    }));
                  }}
                  disabled={report.isPending}
                />
                <Text
                  size="xs"
                  tone={errors.odometerPhoto ? "destructive" : "muted"}
                >
                  {errors.odometerPhoto ??
                    "Obrigatória: uma foto em que dê para ler o km."}
                </Text>
              </Col>
            </Row>
          )}
          <Box className="space-y-1">
            <FilePicker
              label="Nota fiscal ou recibo"
              files={files}
              onChange={(next) => {
                setFiles(next);
                setErrors((current) => ({ ...current, files: undefined }));
              }}
            />
            {errors.files ? (
              <Text tone="destructive">{errors.files}</Text>
            ) : (
              <Text size="xs" tone="muted">
                Tire uma foto na hora ou escolha da galeria.
              </Text>
            )}
          </Box>
          {errors.form && <Alert>{errors.form}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={report.isPending}
              >
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={report.isPending}>
              {report.isPending && (
                <Spinner className="text-primary-foreground" />
              )}
              Registrar manutenção
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
