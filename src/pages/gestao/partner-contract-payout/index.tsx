import { Car, Copy } from "lucide-react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Col, Row } from "@/components/atoms/grid";
import { BackLink } from "@/components/molecules/back-link";
import { EmptyState } from "@/components/molecules/empty-state";
import { MonthYearSelect } from "@/components/molecules/month-year-select";
import { PageHeader } from "@/components/molecules/page-header";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import {
  PartnerPayoutSummary,
  PartnerPayoutSummarySkeleton,
} from "@/components/organisms/partner-payout-summary";
import {
  PartnerPayoutVehicleCard,
  PartnerPayoutVehicleCardSkeleton,
} from "@/components/organisms/partner-payout-vehicle-card";
import { QueryError } from "@/components/organisms/query-error";
import { routeTo } from "@/constants/routes";
import { copyToClipboard } from "@/helpers/clipboard";
import {
  usePartnerContract,
  usePartnerContractPayout,
} from "@/hooks/api/gestao/partners/usePartners";
import { useExpenseMonthFilter } from "@/hooks/ui/useExpenseMonthFilter";
import { cn } from "@/utils/cn";

/**
 * "Calcular repasse": the payout of a calendar month of a partner contract, in
 * any status (a draft is a simulation over real data). The server applies the
 * contract's terms to what really happened — vehicles, rentals' paid days,
 * maintenance — and this screen shows it per vehicle, with the summary to copy.
 * The payout itself is always made outside the system.
 */
export function PartnerContractPayoutPage() {
  const { id = "" } = useParams();
  const { month, setMonth } = useExpenseMonthFilter();
  const contract = usePartnerContract(id);
  const payout = usePartnerContractPayout(id, month);
  const data = payout.data;

  const firstYear = contract.data ? Number(contract.data.startDate.slice(0, 4)) : Number(month.slice(0, 4));
  const lastYear = Math.max(new Date().getFullYear() + 1, Number(month.slice(0, 4)));
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);

  const copy = async () => {
    if (!data) return;
    const ok = await copyToClipboard(data.summaryText);
    if (ok) toast.success("Resumo copiado");
    else toast.error("O navegador não deixou copiar");
  };

  return (
    <Box className="space-y-4 md:space-y-6">
      <BackLink
        to={routeTo.partnerContract(id)}
        label={contract.data ? `${contract.data.code} · ${contract.data.partner.name}` : "Contrato"}
      />
      <PageHeader
        title="Repasse do parceiro"
        actions={
          <Button size="sm" variant="outline" onClick={copy} disabled={!data}>
            <Copy />
            Copiar resumo
          </Button>
        }
      />
      <MonthYearSelect month={month} years={years} onChange={setMonth} />

      {payout.isError ? (
        <QueryError error={payout.error} onRetry={() => payout.refetch()} />
      ) : !data ? (
        <SkeletonRegion label="Calculando o repasse…">
          <Box className="space-y-4 md:space-y-6">
            <PartnerPayoutSummarySkeleton />
            <Row className="gap-y-4">
              {[0, 1].map((i) => (
                <Col key={i} span={12} lg={6}>
                  <PartnerPayoutVehicleCardSkeleton />
                </Col>
              ))}
            </Row>
          </Box>
        </SkeletonRegion>
      ) : (
        <Box
          aria-busy={payout.isRefreshing}
          className={cn(
            "space-y-4 transition-opacity md:space-y-6",
            payout.isRefreshing && "pointer-events-none opacity-60",
          )}
        >
          <PartnerPayoutSummary statement={data} />
          {data.vehicles.length === 0 ? (
            <EmptyState
              icon={Car}
              title="Nenhum veículo com movimento"
              description="Neste mês nenhum veículo do contrato teve locação, pagamento ou manutenção."
            />
          ) : (
            <Row className="gap-y-4">
              {data.vehicles.map((vehicle) => (
                <Col key={vehicle.vehicleId} span={12} lg={6}>
                  <PartnerPayoutVehicleCard vehicle={vehicle} isFixed={data.mode === "FIXED"} />
                </Col>
              ))}
            </Row>
          )}
        </Box>
      )}
    </Box>
  );
}
