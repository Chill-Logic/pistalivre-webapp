import { useState, type FormEvent, type ReactNode } from "react";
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
import { FilePicker } from "@/components/molecules/file-picker";
import { FormField } from "@/components/molecules/form-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { toApiError } from "@/helpers/api-error";
import type { MaintenanceRequestFormErrors } from "@/types/maintenance-request";

export type MaintenanceRequestFormValues = {
  description: string;
  mileage: number;
  odometerPhoto: File;
  photos: File[];
};

type MaintenanceRequestDialogProps = {
  trigger: ReactNode;
  title: string;
  description: string;
  /** Saves; rejects with the API error (its field messages are shown). */
  onSubmit: (values: MaintenanceRequestFormValues) => Promise<unknown>;
  isPending: boolean;
};

/**
 * "Registrar pedido" / "Pedir manutenção": what is needed, the dashboard km
 * and its photo (both required) and, optionally, photos of the problem.
 * Same form for the team and the portal.
 */
export function MaintenanceRequestDialog({
  trigger,
  title,
  description: help,
  onSubmit,
  isPending,
}: MaintenanceRequestDialogProps) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [mileage, setMileage] = useState("");
  const [odometer, setOdometer] = useState<File[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<MaintenanceRequestFormErrors>({});

  const onOpenChange = (next: boolean) => {
    if (isPending) return;
    setOpen(next);
    if (!next) return;
    setDescription("");
    setMileage("");
    setOdometer([]);
    setPhotos([]);
    setErrors({});
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: MaintenanceRequestFormErrors = {};
    if (!description.trim()) next.description = "Diga o que precisa ser feito";
    if (!Number(mileage)) next.mileage = "Informe o km que está no painel";
    if (!odometer[0]) next.odometerPhoto = "Envie a foto do painel";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      description: description.trim(),
      mileage: Number(mileage),
      odometerPhoto: odometer[0],
      photos,
    })
      .then(() => setOpen(false))
      .catch((error) => {
        const apiError = toApiError(error);
        const fields = apiError.fields ?? {};
        setErrors({
          description: fields.description,
          mileage: fields.mileage,
          odometerPhoto: fields.odometerPhoto,
          form:
            fields.description || fields.mileage || fields.odometerPhoto
              ? undefined
              : apiError.message,
        });
      });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent size="lg">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{help}</DialogDescription>
        <Form onSubmit={submit} noValidate className="space-y-4">
          <TextareaField
            label="O que precisa ser feito"
            placeholder="Ex.: trocar a relação, o óleo está vencido"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={errors.description}
            disabled={isPending}
          />
          <Row className="gap-y-4">
            <Col md={4}>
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
            <Col md={8} className="space-y-1">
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
            </Col>
          </Row>
          <Box className="space-y-1">
            <FilePicker
              label="Fotos do problema"
              accept="image/*"
              files={photos}
              onChange={setPhotos}
              disabled={isPending}
            />
            <Text size="xs" tone="muted">
              Opcional: ajuda a equipe a entender o que é.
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
              Enviar pedido
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
