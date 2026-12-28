import { ClipboardCheck, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert } from "@/components/atoms/alert";
import { Box } from "@/components/atoms/box";
import { Col, Row } from "@/components/atoms/grid";
import {
  EmptySectionsCard,
  EmptySectionsProvider,
} from "@/components/organisms/empty-sections";
import { Button } from "@/components/atoms/button";
import { InvoiceItem } from "@/components/molecules/invoice-item";
import { PortalChargeItem } from "@/components/molecules/portal-charge-item";
import { PortalInspectionItem } from "@/components/molecules/portal-inspection-item";
import { PortalMaintenanceItem } from "@/components/molecules/portal-maintenance-item";
import { PortalMaintenanceRequestItem } from "@/components/molecules/portal-maintenance-request-item";
import { ReimbursementItem } from "@/components/molecules/reimbursement-item";
import {
  DocumentsCard,
  DocumentsCardSkeleton,
} from "@/components/organisms/documents-card";
import {
  ListCard,
  ListCardSkeleton,
  ListRowSkeleton,
} from "@/components/organisms/list-card";
import { MaintenanceAttachDialog } from "@/components/organisms/maintenance-attach-dialog";
import { MaintenanceReportDialog } from "@/components/organisms/maintenance-report-dialog";
import { MaintenanceRequestDialog } from "@/components/organisms/maintenance-request-dialog";
import { OilChangeDialog } from "@/components/organisms/oil-change-dialog";
import { OilChangeItem } from "@/components/molecules/oil-change-item";
import { portalRequestKindHelp } from "@/constants/maintenance-request";
import { Text } from "@/components/atoms/text";
import { formatMileage } from "@/utils/format";
import { PortalInspectionDelete } from "@/components/organisms/portal-inspection-delete";
import { ReimbursementRequestDialog } from "@/components/organisms/reimbursement-request-dialog";
import { routeTo } from "@/constants/routes";
import { rentalStageNotice } from "@/helpers/portal";
import {
  usePortalMaintenanceRequests,
  useRequestMaintenance,
} from "@/hooks/api/cliente/rentals/usePortalMaintenanceRequests";
import type { PortalRentalSections as Sections } from "@/types/portal";

/**
 * Everything inside the renter's rental, in the order they need it: pay,
 * prove (contract, CRLV, invoices), then the day-to-day of the vehicle. What
 * shows is decided by the API (progressive disclosure by status).
 */
export function PortalRentalSections({
  rentalId,
  sections,
  readOnly = false,
}: {
  rentalId: string;
  sections: Sections;
  /** Staff's "ver como cliente": same page, no writes nor payment links. */
  readOnly?: boolean;
}) {
  const canWrite = !readOnly && sections.operationalVisible && !sections.closed;
  const notice = rentalStageNotice(sections);
  // The staff's "ver como cliente" has no customer Bearer: no requests there.
  const requests = usePortalMaintenanceRequests(rentalId, !readOnly && sections.operationalVisible);
  const askMaintenance = useRequestMaintenance(rentalId);
  const requestItems = requests.data ?? [];
  // "Cliente cuida do óleo": the oil changes have their own card, first on the page.
  const customerOil = sections.maintenanceRule === "CUSTOMER_OIL";
  // New refunds only when allowed; requests already made stay visible.
  const canRefund = canWrite && sections.allowsReimbursement;
  const oil = sections.oil;
  const oilIds = new Set(oil?.changes.map((c) => c.id) ?? []);
  const otherMaintenances = sections.maintenances.filter((m) => !oilIds.has(m.id));

  return (
    <EmptySectionsProvider>
      <Row className="gap-y-6">
        <Col lg={8} className="space-y-6">
          {notice && <Alert variant="info">{notice}</Alert>}
          {customerOil && oil && (
            <ListCard
              title="Trocas de óleo"
              pinned
              empty={
                canWrite
                  ? "Trocou o óleo? Registre aqui com o km e a foto do painel: fica no histórico de cuidados do veículo."
                  : "Nenhuma troca de óleo registrada."
              }
              isEmpty={oil.changes.length === 0}
              actions={canWrite && <OilChangeDialog rentalId={rentalId} />}
            >
              {oil.kmSinceLastChange !== null && oil.kmSinceLastChange > 0 && (
                <Text
                  size="xs"
                  tone={oil.overdue ? "destructive" : "muted"}
                  className="py-3 tabular-nums"
                >
                  {formatMileage(oil.kmSinceLastChange)} rodados desde a última troca (pelo último km registrado).
                  {oil.overdue && ` Passou de ${formatMileage(sections.oilIntervalKm)}: hora de trocar.`}
                </Text>
              )}
              {[...oil.changes].reverse().map((change) => (
                <OilChangeItem
                  key={change.id}
                  change={change}
                  intervalKm={sections.oilIntervalKm}
                  audience="customer"
                />
              ))}
            </ListCard>
          )}
          <ListCard
            title="Cobranças"
            empty="Nenhuma cobrança nesta locação."
            isEmpty={sections.charges.length === 0}
          >
            {sections.charges.map((charge) => (
              <PortalChargeItem
                key={charge.id}
                charge={charge}
                readOnly={readOnly}
              />
            ))}
          </ListCard>
          {sections.operationalVisible && (
            <ListCard
              title="Vistorias"
              empty="Nenhuma vistoria registrada."
              isEmpty={sections.inspections.length === 0}
              actions={
                canWrite && (
                  <Button asChild size="sm" variant="outline">
                    <Link to={routeTo.portalInspectionNew(rentalId)}>
                      <ClipboardCheck />
                      Realizar vistoria
                    </Link>
                  </Button>
                )
              }
            >
              {sections.inspections.map((inspection) => (
                <PortalInspectionItem
                  key={inspection.id}
                  inspection={inspection}
                  actions={
                    canWrite &&
                    inspection.mine && (
                      <PortalInspectionDelete
                        rentalId={rentalId}
                        inspectionId={inspection.id}
                      />
                    )
                  }
                />
              ))}
            </ListCard>
          )}
        </Col>
        <Col lg={4} className="space-y-6">
          <DocumentsCard
            title="Contrato"
            documents={sections.contracts}
            empty="O contrato aparece aqui quando for gerado."
          />
          {(sections.status === "ACTIVE" || sections.crlv.length > 0) && (
            // The renter has the vehicle only while active (the API sends it then).
            <DocumentsCard
              title="Documento do veículo (CRLV)"
              documents={sections.crlv}
              empty="CRLV ainda não disponível."
            />
          )}
          {sections.financialVisible && (
            <ListCard
              title="Notas fiscais"
              empty="Nenhuma nota fiscal desta locação."
              isEmpty={sections.invoices.length === 0}
            >
              {sections.invoices.map((invoice) => (
                <InvoiceItem key={invoice.id} invoice={invoice} />
              ))}
            </ListCard>
          )}
          {sections.operationalVisible ? (
            <>
              {(sections.allowsReimbursement || sections.reimbursements.length > 0) && (
              <ListCard
                title="Reembolsos"
                empty={
                  canWrite
                    ? customerOil
                      ? "Comprou uma peça que a equipe autorizou? Peça o reembolso aqui. A troca de óleo não entra."
                      : "Pagou algo do veículo do seu bolso? Peça o reembolso aqui."
                    : "Nenhum pedido de reembolso nesta locação."
                }
                isEmpty={sections.reimbursements.length === 0}
                actions={
                  canRefund && (
                    <ReimbursementRequestDialog
                      rentalId={rentalId}
                      triggerVariant="outline"
                    />
                  )
                }
              >
                {sections.reimbursements.map((item) => (
                  <ReimbursementItem
                    key={item.id}
                    reimbursement={item}
                    actions={
                      canRefund &&
                      item.status === "REJECTED" && (
                        <ReimbursementRequestDialog
                          rentalId={rentalId}
                          maintenanceId={item.maintenanceId ?? undefined}
                          fixedAmount={
                            item.maintenanceId ? item.amount : undefined
                          }
                          defaultReason={item.reason}
                          triggerLabel="Pedir de novo"
                        />
                      )
                    }
                  />
                ))}
              </ListCard>
              )}
              <ListCard
                title="Pedidos de manutenção"
                empty={
                  canWrite
                    ? `Viu que o veículo precisa de algo (${customerOil ? "revisão, relação, freio" : "óleo, relação, pneu"})? Peça aqui: a equipe é avisada.`
                    : "Nenhum pedido de manutenção."
                }
                isEmpty={requestItems.length === 0}
                actions={
                  canWrite && (
                    <MaintenanceRequestDialog
                      title="Pedir manutenção"
                      description="Conte o que o veículo precisa. O km e a foto do painel são obrigatórios."
                      isPending={askMaintenance.isPending}
                      kindHelp={portalRequestKindHelp(sections.maintenanceRule)}
                      onSubmit={(values) => askMaintenance.mutateAsync(values)}
                      trigger={
                        <Button variant="outline" size="sm">
                          <ClipboardList />
                          Pedir manutenção
                        </Button>
                      }
                    />
                  )
                }
              >
                {requestItems.map((request) => (
                  <PortalMaintenanceRequestItem key={request.id} request={request} />
                ))}
              </ListCard>
              <ListCard
                title="Manutenções"
                empty={
                  canWrite && !customerOil
                    ? "Nenhuma manutenção registrada. Pagou um serviço no veículo? Registre aqui e peça o reembolso."
                    : "Nenhuma manutenção registrada."
                }
                isEmpty={otherMaintenances.length === 0}
                actions={
                  canWrite && !customerOil && <MaintenanceReportDialog rentalId={rentalId} />
                }
              >
                {otherMaintenances.map((maintenance) => {
                  const live =
                    maintenance.reimbursement &&
                    maintenance.reimbursement.status !== "REJECTED";
                  const canAsk = !customerOil && (maintenance.cost ?? 0) > 0 && !live;
                  return (
                    <PortalMaintenanceItem
                      key={maintenance.id}
                      maintenance={maintenance}
                      actions={
                        canWrite &&
                        maintenance.mine && (
                          <>
                            <MaintenanceAttachDialog
                              rentalId={rentalId}
                              maintenanceId={maintenance.id}
                            />
                            {canAsk && (
                              <ReimbursementRequestDialog
                                rentalId={rentalId}
                                maintenanceId={maintenance.id}
                                fixedAmount={maintenance.cost ?? undefined}
                                defaultReason={`Reembolso da manutenção: ${maintenance.description ?? ""}`.trim()}
                                triggerLabel={
                                  maintenance.reimbursement
                                    ? "Pedir de novo"
                                    : "Pedir reembolso"
                                }
                              />
                            )}
                          </>
                        )
                      }
                    />
                  );
                })}
              </ListCard>
              <DocumentsCard documents={sections.documents} />
            </>
          ) : null}
          {sections.personalDocuments.length > 0 && (
            <DocumentsCard
              title="Meus documentos"
              documents={sections.personalDocuments}
            />
          )}
          <EmptySectionsCard />
        </Col>
      </Row>
    </EmptySectionsProvider>
  );
}

export function PortalRentalSectionsSkeleton() {
  return (
    <Box className="space-y-6">
      <ListCardSkeleton rows={2} row={<ListRowSkeleton />} />
      <DocumentsCardSkeleton />
      <ListCardSkeleton rows={1} row={<ListRowSkeleton />} />
    </Box>
  );
}
