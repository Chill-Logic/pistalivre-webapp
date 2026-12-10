import { UserPlus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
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
import { MoneyField } from "@/components/molecules/money-field";
import { RemoteCombobox } from "@/components/molecules/remote-combobox";
import { CustomerLicenseForm } from "@/components/organisms/customer-license-form";
import { routeTo } from "@/constants/routes";
import { toApiError } from "@/helpers/api-error";
import { useAddAdditionalDriver } from "@/hooks/api/gestao/additional-drivers/useAdditionalDrivers";
import { useCustomer } from "@/hooks/api/gestao/customers/useCustomer";
import { useCustomerOptions } from "@/hooks/ui/useRemoteOptions";
import type { CustomerDetail } from "@/types/customer";
import { calendarDay, todayInBrasilia } from "@/utils/date";

/** The backend's default fee (R$ 50, charged once on the next rent charge). */
export const DEFAULT_ADDITIONAL_DRIVER_FEE = 50;

/** Same rule as the backend: number, issue date and a validity not past. */
function licenseOk(customer: CustomerDetail) {
  if (
    !customer.driverLicense ||
    !customer.driverLicenseIssuedAt ||
    !customer.driverLicenseValidUntil
  )
    return false;
  return calendarDay(customer.driverLicenseValidUntil) >= todayInBrasilia();
}

type AdditionalDriverDialogProps = {
  rental: { id: string; startDate: string; customerId: string };
  /** Customers already on the rental (lessee + drivers): not offered. */
  takenIds: string[];
  /** Opens already on this customer (back from "Cadastrar pessoa nova"). */
  preselect?: { id: string; name: string } | null;
  onPreselectUsed?: () => void;
};

/**
 * "Incluir condutor": an existing customer (a real one — even of another
 * rental — or a pre-registration) or a new person registered on its own page
 * and brought back here. The CNH must be valid; it can be fixed right here.
 * There is no removal: the dialog says so before confirming.
 */
export function AdditionalDriverDialog({
  rental,
  takenIds,
  preselect,
  onPreselectUsed,
}: AdditionalDriverDialogProps) {
  const add = useAddAdditionalDriver(rental.id);
  const customers = useCustomerOptions();
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState({ id: "", name: "" });
  const [startsAt, setStartsAt] = useState("");
  const [fee, setFee] = useState<number | null>(DEFAULT_ADDITIONAL_DRIVER_FEE);
  const [error, setError] = useState<string | null>(null);
  const detail = useCustomer(customer.id);

  const defaultStart = () => {
    const today = todayInBrasilia();
    const start = calendarDay(rental.startDate);
    return today > start ? today : start;
  };

  const reset = (next: { id: string; name: string }) => {
    setCustomer(next);
    setStartsAt(defaultStart());
    setFee(DEFAULT_ADDITIONAL_DRIVER_FEE);
    setError(null);
  };

  // Back from the new-person page: open on the person just registered.
  useEffect(() => {
    if (!preselect) return;
    reset(preselect);
    setOpen(true);
    onPreselectUsed?.();
    // Once per person brought back (their id): `reset` and the parent's
    // callback are new functions every render and would reopen it in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselect?.id]);

  const onOpenChange = (next: boolean) => {
    if (add.isPending) return;
    setOpen(next);
    if (next) reset({ id: "", name: "" });
  };

  const options = customers.options.filter(
    (option) => !takenIds.includes(option.value),
  );
  const picked =
    detail.data && detail.data.id === customer.id ? detail.data : null;
  const cnhOk = picked ? licenseOk(picked) : false;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!customer.id) return setError("Escolha quem será o condutor adicional");
    if (!picked || !cnhOk)
      return setError("A CNH precisa estar válida antes de incluir");
    if (!startsAt) return setError("Informe a partir de quando vale");
    setError(null);
    add.mutate(
      { customerId: customer.id, startsAt, feeAmount: fee ?? 0 },
      {
        onSuccess: () => {
          toast.success(`${customer.name} incluído como condutor adicional`);
          setOpen(false);
        },
        onError: (failure) => setError(toApiError(failure).message),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <UserPlus />
          Incluir condutor
        </Button>
      </DialogTrigger>
      <DialogContent size="lg">
        <DialogTitle>Incluir condutor adicional</DialogTitle>
        <DialogDescription>
          Ele fica autorizado a conduzir o veículo e vira devedor solidário do
          aluguel e dos encargos a partir da data de início. Assina o contrato
          junto com o locatário.
        </DialogDescription>
        <Form onSubmit={onSubmit} noValidate className="space-y-4">
          <Row className="gap-y-4">
            <Col>
              <RemoteCombobox
                label="Quem vai conduzir"
                value={customer.id}
                selectedLabel={customer.name}
                options={options}
                isLoading={customers.isLoading}
                search={customers.search}
                onSearchChange={customers.setSearch}
                onChange={(option) =>
                  setCustomer({ id: option.value, name: option.label })
                }
                placeholder="Selecione um cliente ou pré-cadastro"
                searchPlaceholder="Buscar por nome ou CPF…"
              />
              <Text size="xs" tone="muted" className="mt-1">
                Não está cadastrado?{" "}
                <Button asChild variant="link" size="sm" className="h-auto p-0">
                  <Link to={routeTo.newAdditionalDriver(rental.id)}>
                    Cadastrar pessoa nova
                  </Link>
                </Button>{" "}
                (dá para ler a CNH e o comprovante com o Livrinho).
              </Text>
            </Col>
          </Row>

          {customer.id && detail.isPending && (
            <Box className="flex items-center gap-2">
              <Spinner />
              <Text size="sm" tone="muted">
                Conferindo a CNH…
              </Text>
            </Box>
          )}
          {picked && !cnhOk && (
            <Alert variant="warning" className="space-y-3">
              <Text size="sm">
                A CNH de {picked.name} está vencida ou incompleta. Corrija aqui
                para continuar.
              </Text>
              <CustomerLicenseForm
                key={picked.id}
                customerId={picked.id}
                current={{
                  number: picked.driverLicense,
                  issuedAt: picked.driverLicenseIssuedAt,
                  validUntil: picked.driverLicenseValidUntil,
                }}
                submitLabel="Salvar CNH"
                stacked
                onSaved={() => void detail.refetch()}
              />
            </Alert>
          )}

          {picked && cnhOk && (
            <Row className="gap-y-4">
              <Col md={6}>
                <DateField
                  label="Vale a partir de"
                  value={startsAt}
                  onChange={setStartsAt}
                />
              </Col>
              <Col md={6}>
                <MoneyField
                  label="Taxa de inclusão (0 = sem taxa)"
                  value={fee}
                  onChange={setFee}
                />
              </Col>
              <Col>
                <Text size="xs" tone="muted">
                  A taxa é cobrada uma vez só, discriminada na próxima cobrança
                  de aluguel emitida.
                </Text>
              </Col>
            </Row>
          )}

          <Alert variant="warning">
            Depois de incluído, o condutor adicional não pode ser removido.
          </Alert>
          {error && <Alert>{error}</Alert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={add.isPending}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={add.isPending || !cnhOk}>
              {add.isPending && <Spinner className="text-primary-foreground" />}
              Incluir condutor
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
