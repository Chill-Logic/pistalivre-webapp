import { HandCoins, Link2, RotateCcw, Trash2, Wrench, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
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
import { Text } from "@/components/atoms/text";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { SelectField } from "@/components/molecules/select-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { PassOnCostDialog } from "@/components/organisms/pass-on-cost-dialog";
import { LABEL_MAPS } from "@/constants/label-maps";
import { MAX_PAGE_SIZE } from "@/constants/pagination";
import { queryKeys } from "@/constants/query-keys";
import { routeTo } from "@/constants/routes";
import { toApiError } from "@/helpers/api-error";
import {
  useDeleteMaintenanceRequest,
  useDismissMaintenanceRequest,
  useLinkRequestMaintenance,
  useReopenMaintenanceRequest,
} from "@/hooks/api/gestao/maintenance-requests/useMaintenanceRequestMutations";
import { useMaintenances } from "@/hooks/api/gestao/maintenances/useMaintenances";
import { useLabels } from "@/hooks/ui/useLabels";
import type { MaintenanceRequest } from "@/types/maintenance-request";
import { calendarDay, todayInBrasilia } from "@/utils/date";
import { formatCalendarDate, formatCurrency } from "@/utils/format";

/**
 * How the team closes a request: it became a maintenance (new, pre-filled,
 * or one already registered), it is charged to the customer, or it is
 * dismissed with a reason. Dismissed → reopen; open → delete (a mistake).
 */
export function MaintenanceRequestActions({ request }: { request: MaintenanceRequest }) {
  if (request.status === "DISMISSED") return <ReopenButton request={request} />;
  // Paid by the customer: he charges us (refund), never the reverse.
  const canCharge = !request.customerDebt && !request.maintenance?.paidByCustomer;
  return (
    <>
      {!request.maintenance && (
        <>
          <Button asChild size="sm">
            <Link to={routeTo.newMaintenanceFromRequest(request.id)}>
              <Wrench />
              Virou manutenção
            </Link>
          </Button>
          <LinkExistingDialog request={request} />
        </>
      )}
      {canCharge && (
        <PassOnCostDialog
          source={{
            maintenanceRequestId: request.id,
            ...(request.maintenance ? { maintenanceId: request.maintenance.id } : {}),
          }}
          defaults={{
            amount: request.maintenance?.cost ?? null,
            description: request.description,
            incurredAt: request.maintenance
              ? calendarDay(request.maintenance.performedAt)
              : todayInBrasilia(new Date(request.createdAt)),
            origin: "DAMAGES",
            customer: request.customer,
          }}
          invalidate={queryKeys.maintenances.all}
          trigger={
            <Button size="sm" variant="outline">
              <HandCoins />
              Cobrar do cliente
            </Button>
          }
        />
      )}
      {request.status === "OPEN" && (
        <>
          <DismissDialog request={request} />
          <DeleteButton request={request} />
        </>
      )}
    </>
  );
}

function LinkExistingDialog({ request }: { request: MaintenanceRequest }) {
  const { label } = useLabels();
  const [open, setOpen] = useState(false);
  const [maintenanceId, setMaintenanceId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const link = useLinkRequestMaintenance(request.id);
  const maintenances = useMaintenances({
    page: 1,
    pageSize: MAX_PAGE_SIZE,
    q: "",
    type: "",
    vehicleId: request.vehicle.id,
  });
  const options = (maintenances.data?.items ?? []).map((m) => ({
    value: m.id,
    label: [
      formatCalendarDate(m.performedAt),
      m.services.length
        ? m.services.map((code) => label(LABEL_MAPS.maintenanceService, code)).join(", ")
        : label(LABEL_MAPS.maintenanceType, m.type),
      m.cost != null ? formatCurrency(m.cost) : null,
    ]
      .filter(Boolean)
      .join(" · "),
  }));

  const onOpenChange = (next: boolean) => {
    if (link.isPending) return;
    setOpen(next);
    if (next) {
      setMaintenanceId("");
      setError(null);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!maintenanceId) return setError("Escolha a manutenção");
    link.mutate(maintenanceId, {
      onSuccess: () => setOpen(false),
      onError: (err) => setError(toApiError(err).message),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Link2 />
          Já registrada
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <DialogTitle>Ligar a uma manutenção já registrada</DialogTitle>
        <DialogDescription>
          Uma manutenção deste veículo que resolveu o pedido. O km (se ela não tiver) e a foto do
          painel são copiados para ela.
        </DialogDescription>
        <Form onSubmit={submit} noValidate className="space-y-4">
          {maintenances.data && options.length === 0 ? (
            <Text tone="muted">Nenhuma manutenção registrada neste veículo.</Text>
          ) : (
            <SelectField
              label="Manutenção"
              value={maintenanceId}
              options={options}
              onChange={setMaintenanceId}
              placeholder={maintenances.isPending ? "Carregando…" : "Escolha a manutenção"}
              disabled={link.isPending}
            />
          )}
          {error && <Alert>{error}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={link.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={link.isPending || options.length === 0}>
              {link.isPending && <Spinner />}
              Ligar
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DismissDialog({ request }: { request: MaintenanceRequest }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dismiss = useDismissMaintenanceRequest(request.id);

  const onOpenChange = (next: boolean) => {
    if (dismiss.isPending) return;
    setOpen(next);
    if (next) {
      setNote("");
      setError(null);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!note.trim()) return setError("Diga o motivo");
    dismiss.mutate(note.trim(), {
      onSuccess: () => setOpen(false),
      onError: (err) => setError(toApiError(err).message),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">
          <X />
          Dispensar
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <DialogTitle>Dispensar o pedido</DialogTitle>
        <DialogDescription>
          Fica no histórico do veículo com o motivo. Dá para reabrir depois.
        </DialogDescription>
        <Form onSubmit={submit} noValidate className="space-y-4">
          <TextareaField
            label="Motivo"
            placeholder="Ex.: o cliente desistiu, não precisava trocar"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            error={error ?? undefined}
            disabled={dismiss.isPending}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={dismiss.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={dismiss.isPending}>
              {dismiss.isPending && <Spinner />}
              Dispensar
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function ReopenButton({ request }: { request: MaintenanceRequest }) {
  const reopen = useReopenMaintenanceRequest(request.id);
  return (
    <Button size="sm" variant="outline" disabled={reopen.isPending} onClick={() => reopen.mutate()}>
      {reopen.isPending ? <Spinner /> : <RotateCcw />}
      Reabrir
    </Button>
  );
}

function DeleteButton({ request }: { request: MaintenanceRequest }) {
  const [open, setOpen] = useState(false);
  const remove = useDeleteMaintenanceRequest(request.id);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm" variant="ghost" aria-label="Excluir pedido">
          <Trash2 />
        </Button>
      }
      title="Excluir o pedido?"
      description="Só para pedido registrado por engano: ele e a foto do painel somem. Se o cliente desistiu, prefira Dispensar."
      confirmLabel="Excluir"
      destructive
      isPending={remove.isPending}
      onConfirm={() => remove.mutate(undefined, { onSuccess: () => setOpen(false) })}
    />
  );
}
