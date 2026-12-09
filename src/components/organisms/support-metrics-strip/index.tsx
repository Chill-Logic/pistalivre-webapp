import { Box } from "@/components/atoms/box";
import { Card } from "@/components/atoms/card";
import { Col, Row } from "@/components/atoms/grid";
import { SegmentedControl } from "@/components/atoms/segmented-control";
import { Text } from "@/components/atoms/text";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { SupportMetric, SupportMetricSkeleton } from "@/components/molecules/support-metric";
import { SUPPORT_PERIODS, SUPPORT_WAIT_ALERT_MINUTES } from "@/constants/support";
import { errorMessage } from "@/helpers/api-error";
import { useSupportMetrics } from "@/hooks/api/gestao/support/useSupport";
import type { SupportMetricsPeriod } from "@/types/support";
import { cn } from "@/utils/cn";
import { formatMinutes } from "@/utils/format";
import { formatPercent } from "@/utils/percent";
import { pluralize } from "@/utils/text";

const minutes = (value: number | null) => (value === null ? "—" : formatMinutes(value));

const METRIC_SPANS = { span: 6, md: 4, xl: 2 } as const;

type SupportMetricsStripProps = {
  period: SupportMetricsPeriod;
  onPeriodChange: (period: SupportMetricsPeriod) => void;
};

/**
 * The period's numbers in one compact strip: volume, what the bot solved
 * alone, who is waiting now and the medians of the SLA. General numbers only
 * (no per-person breakdown: owner's rule).
 */
export function SupportMetricsStrip({ period, onPeriodChange }: SupportMetricsStripProps) {
  const metrics = useSupportMetrics(period);
  const data = metrics.data;
  const oldest = data?.oldestWaitingMinutes ?? null;

  return (
    <Card className="px-4 py-3">
      <Box className="mb-3 flex items-center justify-between gap-3">
        <Text weight="semibold">Indicadores</Text>
        <SegmentedControl
          size="sm"
          aria-label="Período dos indicadores"
          value={period}
          onValueChange={onPeriodChange}
          options={SUPPORT_PERIODS}
          className="w-56"
        />
      </Box>
      {metrics.isPending && (
        <SkeletonRegion label="Carregando indicadores…">
          <Row className="gap-y-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Col key={index} {...METRIC_SPANS}>
                <SupportMetricSkeleton />
              </Col>
            ))}
          </Row>
        </SkeletonRegion>
      )}
      {metrics.isError && !data && (
        <Text size="xs" tone="muted">
          Indicadores indisponíveis: {errorMessage(metrics.error)}
        </Text>
      )}
      {data && (
        <Row
          className={cn(
            "gap-y-3 transition-opacity",
            metrics.isPlaceholderData && "opacity-60",
          )}
        >
          <Col {...METRIC_SPANS}>
            <SupportMetric
              label="Atendimentos"
              value={data.total}
              hint={`${data.withoutRegistration} sem cadastro`}
            />
          </Col>
          <Col {...METRIC_SPANS}>
            <SupportMetric
              label="Resolvidos pelo estagiário"
              value={data.botResolutionRate === null ? "—" : formatPercent(data.botResolutionRate)}
              hint={pluralize(data.resolvedByBot, "atendimento", "atendimentos")}
            />
          </Col>
          <Col {...METRIC_SPANS}>
            <SupportMetric
              label="Aguardando agora"
              value={data.waitingTeam}
              hint={oldest === null ? "ninguém esperando" : `espera mais antiga: ${formatMinutes(oldest)}`}
              alert={oldest !== null && oldest > SUPPORT_WAIT_ALERT_MINUTES}
            />
          </Col>
          <Col {...METRIC_SPANS}>
            <SupportMetric
              label="Espera até assumir"
              value={minutes(data.medianMinutes.waitForTeam)}
              hint="mediana"
            />
          </Col>
          <Col {...METRIC_SPANS}>
            <SupportMetric
              label="1ª resposta da equipe"
              value={minutes(data.medianMinutes.firstStaffReply)}
              hint="mediana"
            />
          </Col>
          <Col {...METRIC_SPANS}>
            <SupportMetric
              label="Resolução"
              value={minutes(data.medianMinutes.resolution)}
              hint="mediana"
            />
          </Col>
        </Row>
      )}
    </Card>
  );
}
