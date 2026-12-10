import type { ReactNode } from "react";
import { Alert } from "@/components/atoms/alert";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Card, CardContent } from "@/components/atoms/card";
import { Row } from "@/components/atoms/grid";
import { Heading } from "@/components/atoms/heading";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/atoms/table";
import { Text } from "@/components/atoms/text";
import { InfoItem } from "@/components/molecules/info-item";
import { STATEMENT_TONE_BADGE } from "@/constants/partner-statement";
import type {
  PartnerStatementCharge,
  PartnerStatementDocument,
  PartnerStatementLine,
  PartnerStatementTone,
} from "@/types/partner-statement";
import { cn } from "@/utils/cn";
import { formatCurrency } from "@/utils/format";


const signed = (n: number) =>
  n < 0 ? `− ${formatCurrency(-n)}` : formatCurrency(n);

function Amount({
  value,
  strong,
  forecast,
}: {
  value: number | null;
  strong?: boolean;
  /** Not paid yet: muted and in italics, never read as money in hand. */
  forecast?: boolean;
}) {
  if (value === null) return null;
  return (
    <Text
      inline
      weight={strong ? "bold" : forecast ? "normal" : "medium"}
      tone={forecast ? "muted" : value < 0 ? "destructive" : "default"}
      className={cn("whitespace-nowrap tabular-nums", forecast && "italic")}
    >
      {signed(value)}
    </Text>
  );
}

const isMuted = (line: PartnerStatementLine) =>
  line.kind === "INFO" || line.kind === "FORECAST";

const quantityOf = (line: PartnerStatementLine) =>
  line.quantity === null
    ? null
    : `${line.quantity}${line.unitLabel ? ` ${line.unitLabel}` : ""}`;

/** One line on the phone: description and amount, the days × value under it. */
function MobileLine({ line }: { line: PartnerStatementLine }) {
  const qty = quantityOf(line);
  return (
    <ListItem className="flex items-start justify-between gap-3 py-2">
      <Box className="min-w-0 space-y-0.5">
        <Text size="sm" tone={isMuted(line) ? "muted" : "default"}>
          {line.description}
        </Text>
        {line.detail && (
          <Text size="xs" tone="muted">
            {line.detail}
          </Text>
        )}
        {qty && (
          <Text size="xs" tone="muted" className="tabular-nums">
            {qty}
            {line.unitValue !== null && ` × ${formatCurrency(line.unitValue)}`}
          </Text>
        )}
      </Box>
      <Amount value={line.amount} forecast={line.kind === "FORECAST"} />
    </ListItem>
  );
}

type Vehicle = PartnerStatementDocument["vehicles"][number];

const TONE_TEXT: Record<PartnerStatementTone, "default" | "success" | "destructive"> = {
  neutral: "default",
  success: "success",
  warning: "default",
  danger: "destructive",
};

function ChargePayout({ charge }: { charge: PartnerStatementCharge }) {
  return (
    <Box className="text-right">
      <Amount value={charge.payout} forecast={charge.forecast} />
      {charge.note && (
        <Text size="xs" tone="muted">
          {charge.note}
        </Text>
      )}
    </Box>
  );
}

function VehicleFooter({ vehicle }: { vehicle: Vehicle }) {
  return (
    <>
      <Text weight="semibold">Repasse do veículo</Text>
      {(vehicle.forecast ?? 0) > 0 && (
        <Text size="xs" tone="muted" className="italic">
          + {formatCurrency(vehicle.forecast ?? 0)} previsto
        </Text>
      )}
    </>
  );
}

function VehiclesTable({ doc }: { doc: PartnerStatementDocument }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Cobrança</TableHead>
          <TableHead>Vence</TableHead>
          <TableHead className="text-right">Valor</TableHead>
          <TableHead>Situação</TableHead>
          <TableHead className="text-right">Recebido</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {doc.vehicles.map((vehicle) => [
          <TableRow
            key={`${vehicle.plate}-head`}
            className="bg-foreground/[0.04] hover:bg-foreground/[0.04]"
          >
            <TableCell colSpan={5} className="whitespace-normal">
              <Text weight="semibold">
                {vehicle.title} · {vehicle.plate}
              </Text>
              <Text size="xs" tone="muted">
                {vehicle.contractLabel}
              </Text>
            </TableCell>
          </TableRow>,
          ...(vehicle.rentals ?? []).flatMap((group, g) => [
            <TableRow key={`${vehicle.plate}-g${g}`} className="hover:bg-transparent">
              <TableCell colSpan={5} className="pb-1 pt-4">
                <Text size="sm" weight="semibold">
                  {group.customer}
                </Text>
              </TableCell>
            </TableRow>,
            ...group.charges.map((charge, index) => (
              <TableRow key={`${vehicle.plate}-g${g}-${index}`}>
                <TableCell className="tabular-nums">{charge.period}</TableCell>
                <TableCell className="tabular-nums">{charge.due}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(charge.amount)}
                </TableCell>
                <TableCell className="min-w-44 whitespace-normal">
                  <Text size="sm" tone={TONE_TEXT[charge.tone]}>
                    {charge.situation}
                  </Text>
                </TableCell>
                <TableCell className="min-w-32 whitespace-normal text-right">
                  <ChargePayout charge={charge} />
                </TableCell>
              </TableRow>
            )),
          ]),
          ...vehicle.lines.map((line, index) => (
            <TableRow key={`${vehicle.plate}-${index}`}>
              <TableCell colSpan={2} className="w-full whitespace-normal">
                <Text tone={isMuted(line) ? "muted" : "default"}>
                  {line.description}
                </Text>
                {line.detail && (
                  <Text size="xs" tone="muted">
                    {line.detail}
                  </Text>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap text-right tabular-nums">
                {quantityOf(line)}
              </TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">
                {line.unitValue !== null && `${formatCurrency(line.unitValue)}/dia`}
              </TableCell>
              <TableCell className="text-right">
                <Amount value={line.amount} forecast={line.kind === "FORECAST"} />
              </TableCell>
            </TableRow>
          )),
          <TableRow key={`${vehicle.plate}-total`}>
            <TableCell colSpan={4}>
              <VehicleFooter vehicle={vehicle} />
            </TableCell>
            <TableCell className="text-right">
              <Amount value={vehicle.subtotal} strong />
            </TableCell>
          </TableRow>,
        ])}
      </TableBody>
    </Table>
  );
}

function VehiclesList({ doc }: { doc: PartnerStatementDocument }) {
  return (
    <Box className="space-y-4">
      {doc.vehicles.map((vehicle) => (
        <Box key={vehicle.plate} className="rounded-lg border">
          <Box className="border-b bg-foreground/[0.04] px-3 py-2">
            <Text weight="semibold">
              {vehicle.title} · {vehicle.plate}
            </Text>
            <Text size="xs" tone="muted">
              {vehicle.contractLabel}
            </Text>
          </Box>
          {(vehicle.rentals ?? []).map((group, g) => (
            <Box key={g} className="border-b px-3 pt-3">
              <Text size="sm" weight="semibold">
                {group.customer}
              </Text>
              <List className="divide-y">
                {group.charges.map((charge, index) => (
                  <ListItem
                    key={index}
                    className="flex items-start justify-between gap-3 py-2"
                  >
                    <Box className="min-w-0 space-y-0.5">
                      <Text size="sm" className="tabular-nums">
                        {charge.period}
                      </Text>
                      <Text size="xs" tone="muted" className="tabular-nums">
                        {formatCurrency(charge.amount)}
                        {charge.due && ` · vence ${charge.due}`}
                      </Text>
                      <Text size="xs" tone={TONE_TEXT[charge.tone]}>
                        {charge.situation}
                      </Text>
                    </Box>
                    <ChargePayout charge={charge} />
                  </ListItem>
                ))}
              </List>
            </Box>
          ))}
          <List className="divide-y px-3">
            {vehicle.lines.map((line, index) => (
              <MobileLine key={index} line={line} />
            ))}
            <ListItem className="flex items-start justify-between gap-3 py-2">
              <Box>
                <VehicleFooter vehicle={vehicle} />
              </Box>
              <Amount value={vehicle.subtotal} strong />
            </ListItem>
          </List>
        </Box>
      ))}
    </Box>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box className="space-y-3">
      <Heading level={3} variant="section">
        {title}
      </Heading>
      {children}
    </Box>
  );
}

type PartnerStatementDocumentViewProps = {
  document: PartnerStatementDocument;
  /** The payout receipts of the month (under the summary). */
  receipts?: ReactNode;
};

/**
 * The month's payout statement, as a document (the owner's reference: the
 * Localiza rental statement): header, one table per vehicle, the month's
 * summary (total, paid, balance), the maintenance and the notes. The SAME
 * model as the PDF, for the staff and the partner — what each may see is
 * decided on the server.
 */
export function PartnerStatementDocumentView({
  document: doc,
  receipts,
}: PartnerStatementDocumentViewProps) {
  const staff = doc.audience === "staff";
  return (
    <Card>
      <CardContent className="space-y-6 p-4 md:p-6">
        <Box className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-primary pb-3">
          <Box className="space-y-1">
            <Heading level={2} variant="title">
              Extrato de repasse · {doc.month.label}
            </Heading>
            <Text size="xs" tone="muted">
              {doc.company.name}
              {doc.company.document && ` · CNPJ ${doc.company.document}`}
            </Text>
          </Box>
          <Box className="flex flex-col items-end gap-1">
            <Badge variant={STATEMENT_TONE_BADGE[doc.status.tone]}>
              {doc.status.label}
            </Badge>
            {doc.status.detail && (
              <Text size="xs" tone="muted">
                {doc.status.detail}
              </Text>
            )}
          </Box>
        </Box>

        {doc.headline && (
          <Text size="lg" weight="semibold" className="text-balance">
            {doc.headline}
          </Text>
        )}

        {doc.draft && (
          <Alert variant="warning" role="status">
            Contrato em rascunho: simulação.
          </Alert>
        )}

        <Row as="dl" className="gap-y-3">
          <InfoItem label="Proprietário" span={12} md={6} lg={3}>
            {doc.partner.name}
            {doc.partner.document && (
              <Text size="xs" tone="muted">
                {doc.partner.document}
              </Text>
            )}
          </InfoItem>
          <InfoItem label="Contrato" span={6} md={6} lg={3}>
            {doc.contract.code} · {doc.contract.typeLabel}
          </InfoItem>
          <InfoItem label="Competência" span={6} md={6} lg={3}>
            {doc.month.periodLabel}
          </InfoItem>
          {doc.closingLabel !== null && (
            <InfoItem label="Fechamento" span={12} md={6} lg={3}>
              {doc.closingLabel ?? (doc.closed ? `Fechado em ${doc.closed.at}` : "Em aberto")}
            </InfoItem>
          )}
        </Row>

        <Section title="Demonstrativo por veículo">
          {doc.vehicles.length === 0 ? (
            <Text tone="muted">Nenhum veículo no contrato neste mês.</Text>
          ) : (
            <>
              <Box className="hidden md:block">
                <VehiclesTable doc={doc} />
              </Box>
              <Box className="md:hidden">
                <VehiclesList doc={doc} />
              </Box>
            </>
          )}
        </Section>

        {(doc.adjustments ?? []).map((adjustment) => (
          <Section key={adjustment.title} title={adjustment.title}>
            <List className="divide-y rounded-lg border px-3">
              {adjustment.rows.map((row, index) => (
                <ListItem
                  key={index}
                  className="flex items-start justify-between gap-3 py-2"
                >
                  <Box className="min-w-0">
                    <Text>
                      {row.customer}
                      {row.period && ` · ${row.period}`}
                    </Text>
                    <Text size="xs" tone="muted">
                      {[row.vehicle, row.detail].filter(Boolean).join(" · ")}
                    </Text>
                  </Box>
                  <Amount value={row.amount} />
                </ListItem>
              ))}
              <ListItem className="flex items-center justify-between gap-3 py-2">
                <Text weight="semibold">Total do ajuste</Text>
                <Amount value={adjustment.total} strong />
              </ListItem>
            </List>
          </Section>
        ))}

        <Section title="Resumo do mês">
          <List className="divide-y md:ml-auto md:max-w-md">
            {doc.summary.map((line, index) => (
              <ListItem
                key={`${line.label}-${index}`}
                className={cn(
                  "flex items-start justify-between gap-3 py-2",
                  line.strong && "border-t border-foreground/40",
                )}
              >
                <Box className="min-w-0">
                  <Text weight={line.strong ? "semibold" : "normal"}>
                    {line.label}
                  </Text>
                  {line.detail && (
                    <Text size="xs" tone="muted">
                      {line.detail}
                    </Text>
                  )}
                </Box>
                <Amount value={line.amount} strong={line.strong} />
              </ListItem>
            ))}
          </List>
          {receipts}
        </Section>

        {doc.maintenances.length > 0 && (
          <Section title="Manutenções do mês">
            <List className="divide-y">
              {doc.maintenances.map((m, index) => (
                <ListItem
                  key={`${m.date}-${index}`}
                  className="flex items-start justify-between gap-3 py-2"
                >
                  <Box className="min-w-0">
                    <Text>{m.description}</Text>
                    <Text size="xs" tone="muted">
                      {m.date} · {m.vehicle}
                      {staff && m.payerLabel && ` · Pagou: ${m.payerLabel}`}
                      {m.counted && " · Sai do repasse"}
                    </Text>
                  </Box>
                  {m.amount !== null && (
                    <Text className="whitespace-nowrap tabular-nums">
                      {formatCurrency(m.amount)}
                    </Text>
                  )}
                </ListItem>
              ))}
            </List>
          </Section>
        )}

        <Section title="Observações">
          <List className="list-disc space-y-1 pl-5">
            {doc.notes.map((note) => (
              <ListItem key={note}>
                <Text size="xs" tone="muted">
                  {note}
                </Text>
              </ListItem>
            ))}
          </List>
          <Text size="xs" tone="muted">
            Emitido em {doc.issuedAt}
          </Text>
        </Section>
      </CardContent>
    </Card>
  );
}

export function PartnerStatementDocumentSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-6 p-4 md:p-6">
        <Box className="flex justify-between gap-3 border-b-2 pb-3">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-5 w-24" />
        </Box>
        <Box className="flex flex-wrap gap-6">
          {[0, 1, 2, 3].map((i) => (
            <Box key={i} className="space-y-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-32" />
            </Box>
          ))}
        </Box>
        <Box className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </Box>
        <Box className="space-y-2 md:ml-auto md:max-w-md">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}
