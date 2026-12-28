import { FileText } from "lucide-react";
import { Box } from "@/components/atoms/box";
import { Col, Row } from "@/components/atoms/grid";
import { Skeleton } from "@/components/atoms/skeleton";
import { EmptyState } from "@/components/molecules/empty-state";
import { InvoiceItem } from "@/components/molecules/invoice-item";
import { PageHeader } from "@/components/molecules/page-header";
import { PortalChargeItem } from "@/components/molecules/portal-charge-item";
import { PortalRentalCardSkeleton } from "@/components/molecules/portal-rental-card";
import { ReimbursementItem } from "@/components/molecules/reimbursement-item";
import { WalletKeyItem } from "@/components/molecules/wallet-key-item";
import {
  ListCard,
  ListCardSkeleton,
  ListRowSkeleton,
} from "@/components/organisms/list-card";
import { OilChangeBanner } from "@/components/organisms/oil-change-banner";
import { PortalRentalGroup } from "@/components/organisms/portal-rental-group";
import { QueryBoundary } from "@/components/organisms/query-boundary";
import { ReimbursementRequestDialog } from "@/components/organisms/reimbursement-request-dialog";
import { WalletAddDialog } from "@/components/organisms/wallet-add-dialog";
import { WalletKeyActions } from "@/components/organisms/wallet-key-actions";
import { HOME_REIMBURSEMENTS_LIMIT } from "@/constants/portal";
import {
  openChargesTitle,
  reimbursementsTitle,
  walletPrefill,
} from "@/helpers/portal";
import { isRentalClosed } from "@/helpers/rental";
import { useMyCharges } from "@/hooks/api/cliente/finance/useMyCharges";
import { useMyInvoices } from "@/hooks/api/cliente/finance/useMyInvoices";
import { useMyReimbursements } from "@/hooks/api/cliente/finance/useMyReimbursements";
import { useMyWallet } from "@/hooks/api/cliente/finance/useMyWallet";
import { useWalletMutations } from "@/hooks/api/cliente/finance/useWalletMutations";
import { useMyRentals } from "@/hooks/api/cliente/rentals/useMyRentals";
import { useMyProfile } from "@/hooks/api/cliente/account/useMyProfile";
import { useSession } from "@/hooks/auth/useSession";
import { pluralize } from "@/utils/text";

/**
 * Portal home = the renter's financial hub: rentals, every charge (with pix
 * to pay), authorized invoices, pix keys and reimbursement requests. Each
 * section loads on its own. The renter manages pix keys and asks for
 * refunds here; paying is through the pix/invoice of each charge.
 */
export function PortalHomePage() {
  const rentals = useMyRentals();
  const charges = useMyCharges();
  const invoices = useMyInvoices();
  const wallet = useMyWallet();
  const walletMutations = useWalletMutations();
  const profile = useMyProfile();
  const sessionEmail = useSession().user?.email;
  const reimbursements = useMyReimbursements();
  const activeRentals = (rentals.data ?? []).filter(
    (rental) => rental.status === "ACTIVE",
  );
  // Refund requests need an active rental that has refunds (the API checks both).
  const refundRentals = activeRentals.filter((rental) => rental.allowsReimbursement);
  // "Cliente cuida do óleo": the renter registers each change, from the banner.
  const oilRentals = activeRentals.filter(
    (rental) => rental.maintenanceRule === "CUSTOMER_OIL",
  );
  const pastRentals = (rentals.data ?? []).filter((rental) =>
    isRentalClosed(rental.status),
  );

  return (
    <Box className="space-y-6">
      <PageHeader title="Minhas locações" />
      {oilRentals.map((rental) => (
        <OilChangeBanner
          key={rental.id}
          rental={rental}
          showVehicle={activeRentals.length > 1}
        />
      ))}
      <QueryBoundary
        query={rentals}
        label="Carregando locações…"
        skeleton={
          <Box className="space-y-3">
            <Skeleton shape="text" className="w-28 text-base" />
            <Row className="gap-y-4">
              <Col md={6}>
                <PortalRentalCardSkeleton />
              </Col>
            </Row>
          </Box>
        }
      >
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Nenhuma locação"
              description="Quando a locadora registrar a sua locação, ela aparece aqui."
            />
          ) : (
            <PortalRentalGroup
              title="Locação atual"
              rentals={items.filter((rental) => !isRentalClosed(rental.status))}
              empty="Você não tem locações em andamento."
            />
          )
        }
      </QueryBoundary>

      <Row className="gap-y-6">
        <Col lg={7} className="space-y-6">
          <QueryBoundary
            query={charges}
            label="Carregando cobranças…"
            skeleton={<ListCardSkeleton rows={2} row={<ListRowSkeleton />} />}
          >
            {(items) => (
              <ListCard
                title={openChargesTitle(
                  items.filter((charge) => charge.open).length,
                )}
                empty="Nenhuma cobrança por enquanto."
                isEmpty={items.length === 0}
              >
                {items.map((charge) => (
                  <PortalChargeItem key={charge.id} charge={charge} />
                ))}
              </ListCard>
            )}
          </QueryBoundary>
        </Col>
        <Col lg={5} className="space-y-6">
          <QueryBoundary
            query={invoices}
            label="Carregando notas fiscais…"
            skeleton={<ListCardSkeleton rows={1} row={<ListRowSkeleton />} />}
          >
            {(items) => (
              <ListCard
                title="Notas fiscais"
                empty="Nenhuma nota fiscal emitida."
                isEmpty={items.length === 0}
              >
                {items.map((invoice) => (
                  <InvoiceItem key={invoice.id} invoice={invoice} />
                ))}
              </ListCard>
            )}
          </QueryBoundary>

          <QueryBoundary
            query={reimbursements}
            label="Carregando reembolsos…"
            skeleton={<ListCardSkeleton rows={2} row={<ListRowSkeleton />} />}
          >
            {(items) =>
              (items.length > 0 || refundRentals.length > 0) && (
              <ListCard
                title={reimbursementsTitle(
                  items.filter((item) => item.status === "REJECTED").length,
                )}
                empty="Nenhum pedido de reembolso."
                isEmpty={items.length === 0}
                actions={
                  refundRentals.length > 0 && (
                    <ReimbursementRequestDialog rentals={refundRentals} />
                  )
                }
                footer={
                  items.length > HOME_REIMBURSEMENTS_LIMIT &&
                  `Mais ${pluralize(items.length - HOME_REIMBURSEMENTS_LIMIT, "pedido", "pedidos")} na página de cada locação.`
                }
              >
                {items.slice(0, HOME_REIMBURSEMENTS_LIMIT).map((item) => (
                  <ReimbursementItem
                    key={item.id}
                    reimbursement={item}
                    actions={
                      item.status === "REJECTED" &&
                      refundRentals.some(
                        (rental) => rental.id === item.rental?.id,
                      ) && (
                        <ReimbursementRequestDialog
                          rentalId={item.rental?.id}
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
              )
            }
          </QueryBoundary>

          <QueryBoundary
            query={wallet}
            label="Carregando carteira…"
            skeleton={<ListCardSkeleton rows={1} row={<ListRowSkeleton />} />}
          >
            {(items) => (
              <ListCard
                title="Minha carteira"
                empty="Nenhuma chave pix cadastrada. É para ela que vão os seus reembolsos."
                isEmpty={items.length === 0}
                actions={
                  <WalletAddDialog
                    mutations={walletMutations}
                    prefill={walletPrefill(profile.data, sessionEmail)}
                  />
                }
              >
                {items.map((walletKey) => (
                  <WalletKeyItem
                    key={walletKey.id}
                    walletKey={walletKey}
                    actions={
                      <WalletKeyActions
                        walletKey={walletKey}
                        mutations={walletMutations}
                      />
                    }
                  />
                ))}
              </ListCard>
            )}
          </QueryBoundary>
        </Col>
      </Row>

      {pastRentals.length > 0 && (
        <PortalRentalGroup
          title="Histórico (somente leitura)"
          rentals={pastRentals}
        />
      )}
    </Box>
  );
}
