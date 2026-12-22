import { Link } from "react-router-dom";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Row } from "@/components/atoms/grid";
import { Text } from "@/components/atoms/text";
import { CollapsibleCard } from "@/components/molecules/collapsible-card";
import { InfoItem } from "@/components/molecules/info-item";
import { LeadStatusBadge } from "@/components/molecules/lead-status-badge";
import { LeadBlockPanel } from "@/components/organisms/lead-block-panel";
import { routeTo } from "@/constants/routes";
import {
  leadQualityLabel,
  signalBehaviorLabel,
  signalDeviceLabel,
  signalNetworkLabel,
  signalVisitLabel,
} from "@/helpers/crm";
import type { LeadDetail, LeadSignalEvent } from "@/types/crm";
import { formatDate, formatDateTime } from "@/utils/format";

/**
 * "Ficha técnica": the lead's score and why, the door it came through, what
 * the server and the browser saw on each submission (internet, device, how
 * it was filled) and the other leads tied to it. Nothing here asked the
 * visitor for permission. Staff only.
 */
export function LeadTechnicalCard({ lead }: { lead: LeadDetail }) {
  const { technical, quality } = lead;
  const reasons = quality?.flags.filter((flag) => flag.weight > 0) ?? [];

  return (
    <CollapsibleCard title="Ficha técnica" storageKey="lead-technical">
      <Box className="space-y-5">
        <Row as="dl" className="gap-y-3">
          <InfoItem span={6} md={3} label="Qualidade">
            {quality ? (
              <Box className="flex items-center gap-2">
                <Badge
                  variant={
                    quality.level === "SUSPECT"
                      ? "error"
                      : quality.level === "ATTENTION"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {leadQualityLabel(quality.level)}
                </Badge>
                <Text inline size="sm" className="tabular-nums">
                  {quality.score}/100
                </Text>
              </Box>
            ) : null}
          </InfoItem>
          <InfoItem span={6} md={3} label="Entrou por">
            {technical.entryChannel.label}
          </InfoItem>
          <InfoItem md={6} label="Por que essa nota">
            {reasons.length === 0 ? (
              "Nada fora do normal."
            ) : (
              <Box className="space-y-1">
                {reasons.map((flag) => (
                  <Text key={flag.code} size="sm">
                    • {flag.label}
                    {flag.detail ? (
                      <Text inline size="xs" tone="muted">
                        {" "}
                        ({flag.detail})
                      </Text>
                    ) : null}
                  </Text>
                ))}
              </Box>
            )}
          </InfoItem>
        </Row>

        {technical.block && <LeadBlockPanel leadId={lead.id} block={technical.block} />}

        {technical.events.length === 0 ? (
          <Text size="sm" tone="muted">
            Sem registro técnico: o lead entrou pela equipe ou antes do rastreio
            (07/12/2026).
          </Text>
        ) : (
          technical.events.map((event) => (
            <SignalEvent key={event.id} event={event} />
          ))
        )}

        {technical.linked.length > 0 && (
          <Box className="space-y-2">
            <Text size="sm" weight="semibold">
              Leads ligados
            </Text>
            {technical.linked.map((other) => (
              <Link
                key={other.id}
                to={routeTo.lead(other.id)}
                className="block rounded-md border px-3 py-2 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Box className="flex items-start justify-between gap-2">
                  <Text size="sm" weight="medium" className="min-w-0 truncate">
                    {other.name}
                  </Text>
                  <Box className="flex shrink-0 gap-1">
                    {other.qualityLevel && other.qualityLevel !== "OK" && (
                      <Badge
                        variant={
                          other.qualityLevel === "SUSPECT" ? "error" : "warning"
                        }
                      >
                        {leadQualityLabel(other.qualityLevel)}
                      </Badge>
                    )}
                    <LeadStatusBadge
                      status={other.status}
                      isTest={other.isTest}
                    />
                  </Box>
                </Box>
                <Text size="xs" tone="muted">
                  {other.reasons.join(" · ")} · entrou em{" "}
                  {formatDate(other.createdAt)}
                </Text>
              </Link>
            ))}
          </Box>
        )}

        <Text size="xs" tone="muted">
          {technical.networkSource}
        </Text>
      </Box>
    </CollapsibleCard>
  );
}

function SignalEvent({ event }: { event: LeadSignalEvent }) {
  const network = signalNetworkLabel(event);
  const device = signalDeviceLabel(event);
  const behavior = signalBehaviorLabel(event);
  const visit = signalVisitLabel(event, formatDate);
  const fields = Object.entries(event.behavior?.fields ?? {});

  return (
    <Box className="space-y-3 border-t pt-4">
      <Box className="flex flex-wrap items-baseline justify-between gap-2">
        <Text size="sm" weight="semibold">
          {event.eventLabel}
        </Text>
        <Text size="xs" tone="muted">
          {formatDateTime(event.createdAt)}
        </Text>
      </Box>
      {event.anonymized ? (
        <Text size="sm" tone="muted">
          Dados técnicos apagados pelo prazo de guarda.
        </Text>
      ) : (
        <Row as="dl" className="gap-y-3">
          <InfoItem md={6} label="Internet">
            {[network, event.ip && `IP ${event.ip}`].filter(Boolean).join(" · ") ||
              null}
          </InfoItem>
          <InfoItem span={6} md={3} label="Navegador">
            {event.browser}
          </InfoItem>
          <InfoItem span={6} md={3} label="Visitas">
            {visit || null}
          </InfoItem>
          <InfoItem md={6} label="Aparelho">{device || null}</InfoItem>
          {behavior && <InfoItem md={6} label="Preenchimento">{behavior}</InfoItem>}
          {fields.length > 0 && (
            <InfoItem md={6} label="Campo a campo">
              <Box className="space-y-0.5">
                {fields.map(([name, field]) => (
                  <Text key={name} size="xs">
                    {name}:{" "}
                    {[
                      `${(field.ms / 1000).toFixed(1).replace(".", ",")} s`,
                      field.keys > 0 && `${field.keys} teclas`,
                      field.deletes > 0 && `${field.deletes} apagadas`,
                      field.pastes > 0 && "colou",
                      field.autofill && "preenchido pelo navegador",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                ))}
              </Box>
            </InfoItem>
          )}
          {event.visitorId && (
            <InfoItem md={6} label="Identificação do navegador" mono>
              <Text inline size="xs" className="break-all">
                {event.visitorId}
              </Text>
            </InfoItem>
          )}
        </Row>
      )}
    </Box>
  );
}
