import { FileDown, ReceiptText } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Col, Row } from "@/components/atoms/grid";
import { Spinner } from "@/components/atoms/spinner";
import { EmptyState } from "@/components/molecules/empty-state";
import { PageHeader } from "@/components/molecules/page-header";
import { SelectField } from "@/components/molecules/select-field";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import {
  PartnerAccountMonths,
  PartnerAccountMonthsSkeleton,
} from "@/components/organisms/partner-account-months";
import {
  PartnerAccountSummary,
  PartnerAccountSummarySkeleton,
} from "@/components/organisms/partner-account-summary";
import { PartnerAreaPayoutReceipts } from "@/components/organisms/partner-area-payout-receipts";
import { PartnerStatementMonthNav } from "@/components/organisms/partner-statement-month-nav";
import {
  PartnerStatementDocumentSkeleton,
  PartnerStatementDocumentView,
} from "@/components/organisms/partner-statement-document";
import { QueryError } from "@/components/organisms/query-error";
import { usePartnerHome } from "@/hooks/api/parceiro/area/usePartnerHome";
import {
  usePartnerAreaAccount,
  usePartnerAreaStatement,
  usePartnerAreaStatementPdf,
} from "@/hooks/api/parceiro/area/usePartnerAreaStatement";
import { cn } from "@/utils/cn";

/**
 * The partner's payout statement: every month of the contract (open, paid),
 * the month as a document (the same as the PDF) and the receipts of what was
 * paid. The rent of the customers shows without fines/interest, and the
 * maintenance without anything about reimbursements (server rules).
 * `?contrato=` picks the contract (more than one), `?mes=AAAA-MM` the month.
 */
export function PartnerStatementPage() {
  const [params, setParams] = useSearchParams();
  const home = usePartnerHome();
  const contracts = home.data?.contracts ?? [];
  const contractId = params.get("contrato") ?? contracts[0]?.id ?? "";
  const month = params.get("mes");
  const account = usePartnerAreaAccount(contractId);
  const statement = usePartnerAreaStatement(contractId, month);
  const pdf = usePartnerAreaStatementPdf(contractId);
  const view = statement.data;

  const setParam = (key: string, value: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key === "contrato") next.delete("mes");
        return next;
      },
      { replace: true },
    );

  if (home.isError) {
    return <QueryError error={home.error} onRetry={() => home.refetch()} />;
  }
  if (home.data && contracts.length === 0) {
    return (
      <Box className="space-y-6">
        <PageHeader title="Extrato de repasse" />
        <EmptyState
          icon={ReceiptText}
          title="Nenhum contrato ativo"
          description="Quando o seu contrato for ativado, o extrato de cada mês aparece aqui."
        />
      </Box>
    );
  }

  return (
    <Box className="space-y-4 md:space-y-6">
      <PageHeader
        title="Extrato de repasse"
        actions={
          <Button
            size="sm"
            variant="outline"
            disabled={!view || pdf.isPending}
            onClick={() => view && pdf.mutate(view.key)}
          >
            {pdf.isPending ? <Spinner /> : <FileDown />}
            PDF
          </Button>
        }
      />
      {contracts.length > 1 && (
        <Box className="max-w-sm">
          <SelectField
            label="Contrato"
            value={contractId}
            options={contracts.map((c) => ({ value: c.id, label: c.code }))}
            onChange={(value) => setParam("contrato", value)}
          />
        </Box>
      )}

      {account.isError ? (
        <QueryError error={account.error} onRetry={() => account.refetch()} />
      ) : !account.data ? (
        <SkeletonRegion label="Carregando o extrato…">
          <PartnerAccountSummarySkeleton />
        </SkeletonRegion>
      ) : (
        <PartnerAccountSummary account={account.data} />
      )}

      <Row className="gap-y-4">
        <Col span={12} lg={8} className="space-y-3 lg:order-2">
          {statement.isError ? (
            <QueryError
              error={statement.error}
              onRetry={() => statement.refetch()}
            />
          ) : !view ? (
            <SkeletonRegion label="Montando o extrato do mês…">
              <PartnerStatementDocumentSkeleton />
            </SkeletonRegion>
          ) : (
            <Box
              aria-busy={statement.isRefreshing}
              className={cn(
                "space-y-3 transition-opacity",
                statement.isRefreshing && "pointer-events-none opacity-60",
              )}
            >
              <PartnerStatementMonthNav
                view={view}
                onSelect={(key) => setParam("mes", key)}
              />
              <PartnerStatementDocumentView
                document={view.document}
                receipts={
                  <PartnerAreaPayoutReceipts
                    contractId={contractId}
                    receipts={view.receipts}
                    expenseReceipts={view.expenseReceipts}
                  />
                }
              />
            </Box>
          )}
        </Col>
        <Col span={12} lg={4} className="lg:order-1">
          {!account.data ? (
            <PartnerAccountMonthsSkeleton />
          ) : (
            <PartnerAccountMonths
              months={account.data.months}
              selected={view?.key ?? null}
              onSelect={(key) => setParam("mes", key)}
            />
          )}
        </Col>
      </Row>
    </Box>
  );
}
