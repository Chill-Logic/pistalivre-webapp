import { Copy, FileDown } from "lucide-react";
import { useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Col, Row } from "@/components/atoms/grid";
import { Spinner } from "@/components/atoms/spinner";
import { BackLink } from "@/components/molecules/back-link";
import { PageHeader } from "@/components/molecules/page-header";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import {
  PartnerAccountMonths,
  PartnerAccountMonthsSkeleton,
} from "@/components/organisms/partner-account-months";
import {
  PartnerAccountSummary,
  PartnerAccountSummarySkeleton,
} from "@/components/organisms/partner-account-summary";
import { PartnerExpensesCard } from "@/components/organisms/partner-expenses-card";
import { PartnerSavingsCard } from "@/components/organisms/partner-savings-card";
import { PartnerPayoutPaymentsCard } from "@/components/organisms/partner-payout-payments-card";
import { PartnerPayoutRegisterDialog } from "@/components/organisms/partner-payout-register-dialog";
import { PartnerStatementMonthNav } from "@/components/organisms/partner-statement-month-nav";
import {
  PartnerStatementDocumentSkeleton,
  PartnerStatementDocumentView,
} from "@/components/organisms/partner-statement-document";
import { QueryError } from "@/components/organisms/query-error";
import { RecordAttachments } from "@/components/organisms/record-attachments";
import { routeTo } from "@/constants/routes";
import { queryKeys } from "@/constants/query-keys";
import { copyToClipboard } from "@/helpers/clipboard";
import { usePartnerContract } from "@/hooks/api/gestao/partners/usePartners";
import {
  usePartnerAccount,
  usePartnerStatement,
  usePartnerStatementPdf,
} from "@/hooks/api/gestao/partners/usePartnerStatement";
import { cn } from "@/utils/cn";

/**
 * "Extrato do parceiro" (10/12/2026, owner: "um extrato bem profissional,
 * tipo o da Localiza"): every month of the contract with its situation
 * (open, paid, partly paid), the month's statement as a document (the same
 * as the PDF), the payouts recorded and "Registrar repasse pago". The system
 * only records: the payout is always paid outside. `?mes=AAAA-MM` picks the
 * month (none = the oldest open one, else the current one).
 */
export function PartnerContractPayoutPage() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const month = params.get("mes");
  const contract = usePartnerContract(id);
  const account = usePartnerAccount(id);
  const statement = usePartnerStatement(id, month);
  const pdf = usePartnerStatementPdf(id);
  const view = statement.data;

  const select = (key: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set("mes", key);
        return next;
      },
      { replace: true },
    );

  const copy = async () => {
    if (!view) return;
    const ok = await copyToClipboard(view.summaryText);
    if (ok) toast.success("Resumo copiado");
    else toast.error("O navegador não deixou copiar");
  };

  const expenseReceipts = (view?.expenseReceipts ?? []).filter(
    (r) => r.documents.length > 0,
  );
  const receipts =
    view &&
    (view.receipts.some((r) => r.documents.length > 0) ||
      expenseReceipts.length > 0) ? (
      <Box className="space-y-2">
        {view.receipts
          .filter((r) => r.documents.length > 0)
          .map((r) => (
            <RecordAttachments
              key={r.paymentId}
              owner={{ type: "PARTNER_PAYOUT_PAYMENT", id: r.paymentId }}
              attachments={r.documents}
              invalidate={queryKeys.partners.contractAccount(id)}
              withAttach={false}
            />
          ))}
        {expenseReceipts.map((r) => (
          <RecordAttachments
            key={r.expenseId}
            owner={{ type: "PARTNER_EXPENSE", id: r.expenseId }}
            attachments={r.documents}
            invalidate={queryKeys.partners.contractExpenses(id)}
            withAttach={false}
          />
        ))}
      </Box>
    ) : null;

  return (
    <Box className="space-y-4 md:space-y-6">
      <BackLink
        to={routeTo.partnerContract(id)}
        label={
          contract.data
            ? `${contract.data.code} · ${contract.data.partner.name}`
            : "Contrato"
        }
      />
      <PageHeader
        title="Extrato do parceiro"
        actions={
          <Box className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={copy} disabled={!view}>
              <Copy />
              Copiar resumo
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!view || pdf.isPending}
              onClick={() => view && pdf.mutate(view.key)}
            >
              {pdf.isPending ? <Spinner /> : <FileDown />}
              PDF
            </Button>
            {account.data && (
              <PartnerPayoutRegisterDialog
                contractId={id}
                account={account.data}
                defaultMonth={view?.key ?? null}
              />
            )}
          </Box>
        }
      />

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
              <PartnerStatementMonthNav view={view} onSelect={select} />
              <PartnerStatementDocumentView
                document={view.document}
                receipts={receipts}
              />
            </Box>
          )}
        </Col>
        <Col span={12} lg={4} className="space-y-4 lg:order-1">
          {!account.data ? (
            <PartnerAccountMonthsSkeleton />
          ) : (
            <>
              <PartnerSavingsCard contractId={id} />
              <PartnerAccountMonths
                months={account.data.months}
                selected={view?.key ?? null}
                onSelect={select}
              />
              <PartnerPayoutPaymentsCard
                contractId={id}
                payments={account.data.payments}
              />
              <PartnerExpensesCard
                contractId={id}
                vehicles={contract.data?.vehicles ?? []}
              />
            </>
          )}
        </Col>
      </Row>
    </Box>
  );
}
