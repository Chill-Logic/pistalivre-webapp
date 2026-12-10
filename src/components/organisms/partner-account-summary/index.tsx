import { Col, Row } from "@/components/atoms/grid";
import { StatCard, StatCardSkeleton } from "@/components/molecules/stat-card";
import type { PartnerAccount } from "@/types/partner-statement";
import { formatCurrency } from "@/utils/format";

const months = (n: number) => `${n} ${n === 1 ? "mês" : "meses"}`;

/** The account at a glance: payout of the ended months, paid, open, credit. */
export function PartnerAccountSummary({ account }: { account: PartnerAccount }) {
  const { totals } = account;
  return (
    <Row className="gap-y-4">
      <Col span={12} md={3}>
        <StatCard
          label="Saldo em aberto"
          value={formatCurrency(totals.balance)}
          tone={totals.overdueMonths ? "destructive" : "default"}
          hint={
            totals.openMonths
              ? `${months(totals.openMonths)} em aberto${totals.overdueMonths ? `, ${totals.overdueMonths} vencido${totals.overdueMonths === 1 ? "" : "s"}` : ""}`
              : "Nada em aberto"
          }
        />
      </Col>
      <Col span={6} md={3}>
        <StatCard
          label="A repassar"
          value={formatCurrency(totals.payout)}
          hint="Meses terminados"
        />
      </Col>
      <Col span={6} md={3}>
        <StatCard label="Pago" value={formatCurrency(totals.paid)} />
      </Col>
      <Col span={12} md={3}>
        <StatCard
          label="Crédito"
          value={formatCurrency(totals.credit)}
          hint="Pago a mais: abate os próximos meses"
        />
      </Col>
    </Row>
  );
}

export function PartnerAccountSummarySkeleton() {
  return (
    <Row className="gap-y-4">
      {([12, 6, 6, 12] as const).map((span, i) => (
        <Col key={i} span={span} md={3}>
          <StatCardSkeleton />
        </Col>
      ))}
    </Row>
  );
}
