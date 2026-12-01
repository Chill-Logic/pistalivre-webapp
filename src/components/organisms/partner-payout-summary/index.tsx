import { Alert } from "@/components/atoms/alert";
import { Box } from "@/components/atoms/box";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { Col, Row } from "@/components/atoms/grid";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { StatCard, StatCardSkeleton } from "@/components/molecules/stat-card";
import type { PartnerPayoutStatement } from "@/types/partner-payout";
import { formatCurrency } from "@/utils/format";

const days = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

/** The month at a glance, how the total was reached, the rule and the warnings. */
export function PartnerPayoutSummary({ statement }: { statement: PartnerPayoutStatement }) {
  const { totals, mode } = statement;
  const isFixed = mode === "FIXED";
  const steps: { label: string; value: number; sign?: "-" | "="; strong?: boolean }[] = [
    isFixed
      ? { label: "Valor dos dias pagos", value: totals.gross }
      : { label: "Aluguel recebido", value: totals.received },
    ...(!isFixed && totals.gross !== totals.received
      ? [{ label: "Parte do parceiro", value: totals.gross, sign: "=" as const }]
      : []),
    ...(totals.fee ? [{ label: "Taxa da empresa", value: totals.fee, sign: "-" as const }] : []),
    ...(totals.maintenanceShare
      ? [{ label: "Manutenção descontada", value: totals.maintenanceShare, sign: "-" as const }]
      : []),
    ...(totals.carryIn
      ? [
          { label: "Subtotal do mês", value: totals.subtotal, sign: "=" as const },
          { label: "Saldo de meses anteriores", value: totals.carryIn, sign: "-" as const },
        ]
      : []),
    { label: "Repasse do mês", value: totals.payout, sign: "=", strong: true },
  ];

  return (
    <Box className="space-y-4">
      <Row className="gap-y-4">
        <Col span={12} md={3}>
          <StatCard
            label={statement.partial ? "Repasse até agora" : "Repasse do mês"}
            value={formatCurrency(totals.payout)}
            hint={totals.carryOut ? `${formatCurrency(totals.carryOut)} ficam para o próximo mês` : undefined}
          />
        </Col>
        <Col span={6} md={3}>
          <StatCard
            label="Dias pagos"
            value={totals.paidDays + totals.latePaidDays}
            hint={totals.latePaidDays ? `${days(totals.latePaidDays)} de meses anteriores` : undefined}
          />
        </Col>
        <Col span={6} md={3}>
          <StatCard
            label="Dias em aberto"
            value={totals.unpaidDays}
            tone={totals.unpaidDays ? "destructive" : "default"}
          />
        </Col>
        <Col span={12} md={3}>
          <StatCard
            label="Aluguel recebido"
            value={formatCurrency(totals.received)}
            hint="Dinheiro que entrou no mês, sem caução nem multa"
          />
        </Col>
      </Row>
      <Row className="gap-y-4">
        <Col span={12} lg={5}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-base">Como chegamos no valor</CardTitle>
            </CardHeader>
            <CardContent>
              <List className="divide-y">
                {steps.map((step) => (
                  <ListItem key={step.label} className="flex items-center justify-between gap-3 py-2">
                    <Text size="sm" weight={step.strong ? "semibold" : "normal"} tone={step.strong ? "foreground" : "muted"}>
                      {step.sign === "-" ? "− " : step.sign === "=" ? "= " : ""}
                      {step.label}
                    </Text>
                    <Text size="sm" weight={step.strong ? "bold" : "medium"} className="tabular-nums">
                      {formatCurrency(step.value)}
                    </Text>
                  </ListItem>
                ))}
                {totals.carryOut > 0 && (
                  <ListItem className="flex items-center justify-between gap-3 py-2">
                    <Text size="sm" tone="muted">Fica para o próximo mês</Text>
                    <Text size="sm" weight="medium" className="tabular-nums">
                      {formatCurrency(totals.carryOut)}
                    </Text>
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Col>
        <Col span={12} lg={7}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-base">Regra do contrato</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Text size="sm">{statement.rule}</Text>
              {statement.warnings.map((warning) => (
                <Alert key={warning} variant="warning" role="status">
                  {warning}
                </Alert>
              ))}
            </CardContent>
          </Card>
        </Col>
      </Row>
    </Box>
  );
}

export function PartnerPayoutSummarySkeleton() {
  return (
    <Box className="space-y-4">
      <Row className="gap-y-4">
        {[0, 1, 2, 3].map((i) => (
          <Col key={i} span={i === 0 || i === 3 ? 12 : 6} md={3}>
            <StatCardSkeleton />
          </Col>
        ))}
      </Row>
      <Row className="gap-y-4">
        <Col span={12} lg={5}>
          <Card>
            <CardContent className="space-y-3 p-4 md:p-6">
              <Skeleton shape="text" className="w-40 text-base" />
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} shape="text" className="w-full text-sm" />
              ))}
            </CardContent>
          </Card>
        </Col>
        <Col span={12} lg={7}>
          <Card>
            <CardContent className="space-y-3 p-4 md:p-6">
              <Skeleton shape="text" className="w-32 text-base" />
              <Skeleton shape="text" className="w-full text-sm" />
              <Skeleton shape="text" className="w-3/4 text-sm" />
            </CardContent>
          </Card>
        </Col>
      </Row>
    </Box>
  );
}
