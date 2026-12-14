import type { ReactNode } from "react";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Card } from "@/components/atoms/card";
import { Row } from "@/components/atoms/grid";
import { Heading } from "@/components/atoms/heading";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { InfoItem } from "@/components/molecules/info-item";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { SupportStatusBadge } from "@/components/molecules/support-status-badge";
import { TextLink } from "@/components/molecules/text-link";
import { ROUTES, routeTo } from "@/constants/routes";
import { supportPhone, supportTime } from "@/helpers/support";
import { useCustomerCharges } from "@/hooks/api/gestao/customers/useCustomerCharges";
import type { SupportTicketDetail } from "@/types/support";
import { cn } from "@/utils/cn";
import { formatDate, formatMinutes } from "@/utils/format";
import { pluralize } from "@/utils/text";

/** "09/12/2026 14:32" in Brasília. */
const stamp = (value: string) => `${formatDate(value)} ${supportTime(value)}`;

/** "09/12/2026 14:32 (4 min depois)": how long after the previous step. */
const stampAfter = (value: string | null, from: string | null) => {
  if (!value) return null;
  if (!from) return stamp(value);
  const minutes = (new Date(value).getTime() - new Date(from).getTime()) / 60_000;
  return `${stamp(value)} (${formatMinutes(minutes)} depois)`;
};

type SupportTicketAsideProps = {
  ticket: SupportTicketDetail;
  hrefFor: (id: string) => string;
  className?: string;
};

/**
 * Beside the conversation: who the customer is (with the open charges),
 * their rentals, the subjects, the SLA stamps and the previous protocols of
 * the same number.
 */
export function SupportTicketAside({ ticket, hrefFor, className }: SupportTicketAsideProps) {
  return (
    <Card className={cn("scrollbar-quiet min-h-0 divide-y overflow-y-auto", className)}>
      <AsideSection title={!ticket.customer && ticket.partner ? "Parceiro" : "Cliente"}>
        {ticket.customer ? (
          <Box className="space-y-1">
            <TextLink to={routeTo.customer(ticket.customer.id)}>{ticket.customer.name}</TextLink>
            <Text size="xs" tone="muted" className="tabular-nums">
              {supportPhone(ticket.phone)}
              {ticket.contactName && ticket.contactName !== ticket.customer.name
                ? ` · no WhatsApp: ${ticket.contactName}`
                : ""}
            </Text>
            <CustomerOpenCharges customerId={ticket.customer.id} />
          </Box>
        ) : ticket.partner ? (
          <Box className="space-y-1">
            <TextLink to={routeTo.partner(ticket.partner.id)}>{ticket.partner.name}</TextLink>
            <Text size="xs" tone="muted" className="tabular-nums">
              Parceiro · {supportPhone(ticket.phone)}
            </Text>
          </Box>
        ) : (
          <Box className="space-y-1">
            <Text weight="medium">{ticket.contactName ?? supportPhone(ticket.phone)}</Text>
            <Text size="xs" tone="muted" className="tabular-nums">
              Sem cadastro · {supportPhone(ticket.phone)}
            </Text>
            <TextLink to={ROUTES.customerNew} className="text-xs">
              Cadastrar cliente
            </TextLink>
          </Box>
        )}
      </AsideSection>

      {ticket.customer && (
        <AsideSection title="Locações">
          {ticket.rentals.length === 0 ? (
            <Text size="xs" tone="muted">
              Nenhuma locação.
            </Text>
          ) : (
            <List className="space-y-2">
              {ticket.rentals.map((rental) => (
                <ListItem key={rental.id} className="space-y-0.5">
                  <Box className="flex items-center justify-between gap-2">
                    <TextLink to={routeTo.rental(rental.id)}>{rental.code}</TextLink>
                    <Badge variant="outline">{rental.statusLabel}</Badge>
                  </Box>
                  <Text size="xs" tone="muted">
                    {[rental.vehicleLabel, rental.plate].filter(Boolean).join(" · ")}
                  </Text>
                </ListItem>
              ))}
            </List>
          )}
        </AsideSection>
      )}

      <AsideSection title="Assuntos">
        {ticket.topics.length === 0 ? (
          <Text size="xs" tone="muted">
            Nenhum assunto identificado ainda.
          </Text>
        ) : (
          <Box className="flex flex-wrap gap-1.5">
            {ticket.topics.map((topic) => (
              <Badge key={topic.topic}>{topic.label}</Badge>
            ))}
          </Box>
        )}
      </AsideSection>

      <AsideSection title="Linha do tempo">
        <Row as="dl" className="gap-y-3">
          <InfoItem label="Aberto" span={12}>
            {stamp(ticket.openedAt)}
          </InfoItem>
          <InfoItem label="1ª resposta do Livrinho" span={12}>
            {stampAfter(ticket.firstBotReplyAt, ticket.openedAt)}
          </InfoItem>
          <InfoItem label="Pediu a equipe" span={12} multiline>
            {ticket.escalatedAt
              ? [stamp(ticket.escalatedAt), ticket.escalationReason].filter(Boolean).join("\n")
              : null}
          </InfoItem>
          <InfoItem label="Assumido" span={12}>
            {ticket.assignedAt
              ? `${stampAfter(ticket.assignedAt, ticket.escalatedAt)}${ticket.assignedUser ? ` · ${ticket.assignedUser.name}` : ""}`
              : null}
          </InfoItem>
          <InfoItem label="1ª resposta da equipe" span={12}>
            {stampAfter(ticket.firstStaffReplyAt, ticket.assignedAt ?? ticket.escalatedAt)}
          </InfoItem>
          <InfoItem label="Encerrado" span={12} multiline>
            {ticket.closedAt
              ? [
                  [stamp(ticket.closedAt), ticket.closeReasonLabel, ticket.closedBy?.name]
                    .filter(Boolean)
                    .join(" · "),
                  ticket.closeNote,
                ]
                  .filter(Boolean)
                  .join("\n")
              : null}
          </InfoItem>
        </Row>
      </AsideSection>

      <AsideSection title="Atendimentos anteriores">
        {ticket.previous.length === 0 ? (
          <Text size="xs" tone="muted">
            Primeiro atendimento deste número.
          </Text>
        ) : (
          <List className="space-y-2">
            {ticket.previous.map((previous) => (
              <ListItem key={previous.id} className="flex items-center justify-between gap-2">
                <Box className="min-w-0">
                  <TextLink to={hrefFor(previous.id)}>{previous.protocol}</TextLink>
                  <Text size="xs" tone="muted">
                    {formatDate(previous.openedAt)}
                  </Text>
                </Box>
                <SupportStatusBadge status={previous.status} label={previous.statusLabel} />
              </ListItem>
            ))}
          </List>
        )}
      </AsideSection>
    </Card>
  );
}

function AsideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box className="space-y-3 p-4">
      <Heading level={3} variant="section" className="text-sm">
        {title}
      </Heading>
      {children}
    </Box>
  );
}

/** Counts only: the amounts are the server's business (shown on the customer's page). */
function CustomerOpenCharges({ customerId }: { customerId: string }) {
  const charges = useCustomerCharges(customerId);
  if (charges.isPending) return <Skeleton shape="text" className="w-40 text-xs" />;
  if (!charges.data) return null;
  const situations = charges.data.map((charge) => charge.situation);
  const open = situations.filter((s) => s === "open" || s === "overdue").length;
  const overdue = situations.filter((s) => s === "overdue").length;
  if (open === 0) {
    return (
      <Text size="xs" tone="muted">
        Nenhuma cobrança em aberto.
      </Text>
    );
  }
  return (
    <Text size="xs" className="flex flex-wrap items-center gap-1.5">
      {pluralize(open, "cobrança em aberto", "cobranças em aberto")}
      {overdue > 0 && (
        <Badge variant="error">{pluralize(overdue, "vencida", "vencidas")}</Badge>
      )}
      <TextLink to={routeTo.customer(customerId)} className="text-xs">
        Ver na ficha
      </TextLink>
    </Text>
  );
}

export function SupportTicketAsideSkeleton({ className }: { className?: string }) {
  return (
    <Card className={cn("min-h-0 overflow-hidden", className)}>
      <SkeletonRegion label="Carregando ficha…" className="divide-y">
        {[3, 2, 1, 4].map((lines, index) => (
          <Box key={index} className="space-y-2 p-4">
            <Skeleton shape="text" className="w-24 text-sm" />
            {Array.from({ length: lines }, (_, line) => (
              <Skeleton key={line} shape="text" className="w-40 text-xs" />
            ))}
          </Box>
        ))}
      </SkeletonRegion>
    </Card>
  );
}
