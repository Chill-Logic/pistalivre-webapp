import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
} from "react-router-dom";
import { RedirectIfAuthenticated } from "./guards/RedirectIfAuthenticated";
import { RequireAuth } from "./guards/RequireAuth";
import {
  CompanyEditPage,
  CompanyPage,
  ContractTemplateDetailPage,
  ContractTemplateEditPage,
  ContractTemplateNewPage,
  CrmPage,
  CustomerDetailPage,
  CustomerEditPage,
  RentalEditPage,
  RentalNewPage,
  CustomerNewPage,
  CustomerLoginPage,
  LeadCapturePage,
  PreRegistrationPage,
  PayPage,
  QuestionnairePage,
  QuestionnaireStartPage,
  CustomersPage,
  DashboardPage,
  DebtDetailPage,
  DebtEditPage,
  DebtNewPage,
  DocumentsPage,
  DocumentPage,
  AiConsentPage,
  AiActionsPage,
  ManualPage,
  NotificationSettingsPage,
  AsaasNotificationTemplatesPage,
  CardFeeSettingsPage,
  BillingRulesPage,
  AiAttachmentsPage,
  PartnerContractNewPage,
  PartnerContractEditPage,
  AiUsagePage,
  AuditGapsPage,
  AuditPage,
  AuditSectionPage,
  IntegrationsAppsPage,
  IntegrationsWhatsAppPage,
  IntegrationsPage,
  IntegrationsPermissionsPage,
  IntegrationsSectionPage,
  FinanceBillsPage,
  FinanceCardsPage,
  FinanceDebtsPage,
  FinancePage,
  FinanceSectionPage,
  FinanceStatementPage,
  LeadDetailPage,
  LeadNewPage,
  ModelsContractsPage,
  ModelsInspectionPage,
  ModelsProposalsPage,
  ModelsSectionPage,
  ProposalTemplateEditPage,
  ProposalTemplateNewPage,
  CrmLinksPage,
  PlansPage,
  ProjectionsPage,
  PlanEditPage,
  PlanNewPage,
  InspectionDetailPage,
  InspectionNewPage,
  InspectionsPage,
  MaintenanceDetailPage,
  NoteDetailPage,
  MaintenanceEditPage,
  MaintenanceNewPage,
  MaintenancesPage,
  MaintenanceAnalysisPage,
  PortalHomePage,
  PortalRentalDetailPage,
  PortalRentalStatementPage,
  RentalStatementPage,
  AdditionalDriverNewPage,
  RentalContractNewPage,
  RentalCustomerViewPage,
  PortalInspectionNewPage,
  ReimbursementsPage,
  SupportPage,
  RentalDetailPage,
  SupplierDetailPage,
  SupplierEditPage,
  SupplierNewPage,
  SuppliersPage,
  UserDetailPage,
  UserEditPage,
  UserNewPage,
  UsersPage,
  RentalsPage,
  VehicleDetailPage,
  VehicleEditPage,
  VehicleCatalogPage,
  VehicleCategoriesPage,
  LandingEditorPage,
  PublicLandingPage,
  LandingPreviewPage,
  VehicleNewPage,
  VehiclesPage,
  ProposalsPage,
  ProposalDetailPage,
  ProposalNewPage,
  SignaturesPage,
  SignatureDetailPage,
  SignatureLinkPage,
  PartnersPage,
  PartnerNewPage,
  PartnerDetailPage,
  PartnerEditPage,
  PartnerContractPage,
  PartnerContractDocumentPage,
  PartnerContractPayoutPage,
  PartnerHomePage,
  PartnerLoginPage,
  PartnerProfilePage,
  PartnerStatementPage,
  PartnerViewAsPage,
  PartnerRentalPage,
  PartnerRentalStatementPage,
  PartnerVehiclePage,
  PartnerVehiclesPage,
  PartnerRentalsPage,
} from "./pages";
import {
  HOST_REALM,
  IS_LANDING_HOST,
  LEGACY_ROUTES,
  REALM_PREFIX,
  ROUTES,
  routeTo,
} from "@/constants/routes";
import { LegacyRedirect } from "@/components/molecules/legacy-redirect";
import { RealmPrefixRedirect } from "@/components/molecules/realm-prefix-redirect";
import { LoginPage } from "@/pages/gestao/login";
import { NotFoundPage } from "@/pages/comum/not-found";
import { RouteErrorPage } from "@/pages/comum/route-error";
import type { Realm } from "@/types/auth";

/** Partner area: read only, the partner's vehicles and their rentals. */
const partnerRoutes: RouteObject[] = [
  // "Ver como o parceiro" (admin): takes the token, then the guards apply.
  { path: ROUTES.partnerAreaViewAs, element: <PartnerViewAsPage /> },
  {
    element: <RedirectIfAuthenticated realm="parceiro" />,
    children: [
      { path: ROUTES.partnerAreaLogin, element: <PartnerLoginPage /> },
    ],
  },
  {
    element: <RequireAuth realm="parceiro" />,
    children: [
      { path: ROUTES.partnerArea, element: <PartnerHomePage /> },
      { path: ROUTES.partnerAreaVehicles, element: <PartnerVehiclesPage /> },
      { path: ROUTES.partnerAreaVehicle, element: <PartnerVehiclePage /> },
      { path: ROUTES.partnerAreaRentals, element: <PartnerRentalsPage /> },
      { path: ROUTES.partnerAreaRental, element: <PartnerRentalPage /> },
      {
        path: ROUTES.partnerAreaRentalStatement,
        element: <PartnerRentalStatementPage />,
      },
      { path: ROUTES.partnerAreaProfile, element: <PartnerProfilePage /> },
      { path: ROUTES.partnerAreaStatement, element: <PartnerStatementPage /> },
    ],
  },
];

const portalRoutes: RouteObject[] = [
  // Public, logged in or not: lead capture and the questionnaire.
  { path: ROUTES.portalLeadCapture, element: <LeadCapturePage /> },
  {
    path: ROUTES.portalQuestionnaireStart,
    element: <QuestionnaireStartPage />,
  },
  { path: ROUTES.portalQuestionnaire, element: <QuestionnairePage /> },
  { path: ROUTES.portalPreRegistration, element: <PreRegistrationPage /> },
  { path: ROUTES.portalPay, element: <PayPage /> },
  {
    element: <RedirectIfAuthenticated realm="cliente" />,
    children: [{ path: ROUTES.portalLogin, element: <CustomerLoginPage /> }],
  },
  {
    element: <RequireAuth realm="cliente" />,
    children: [
      { path: ROUTES.portal, element: <PortalHomePage /> },
      { path: ROUTES.portalRental, element: <PortalRentalDetailPage /> },
      {
        path: ROUTES.portalRentalStatement,
        element: <PortalRentalStatementPage />,
      },
      {
        path: ROUTES.portalInspectionNew,
        element: <PortalInspectionNewPage />,
      },
      {
        path: LEGACY_ROUTES.portalPassword,
        element: <LegacyRedirect to={() => ROUTES.portal} />,
      },
    ],
  },
];

const gestaoRoutes: RouteObject[] = [
  {
    element: <RedirectIfAuthenticated realm="gestao" />,
    children: [{ path: ROUTES.login, element: <LoginPage /> }],
  },
  {
    element: <RequireAuth realm="gestao" />,
    children: [
      { path: ROUTES.dashboard, element: <DashboardPage /> },
      { path: ROUTES.vehicles, element: <VehiclesPage /> },
      { path: ROUTES.vehicleNew, element: <VehicleNewPage /> },
      { path: ROUTES.vehicleCatalog, element: <VehicleCatalogPage /> },
      { path: ROUTES.vehicleCategories, element: <VehicleCategoriesPage /> },
      { path: ROUTES.landingEditor, element: <LandingEditorPage /> },
      { path: ROUTES.landingPreview, element: <LandingPreviewPage /> },
      { path: ROUTES.vehicleDetail, element: <VehicleDetailPage /> },
      { path: ROUTES.vehicleEdit, element: <VehicleEditPage /> },
      { path: ROUTES.inspectionNew, element: <InspectionNewPage /> },
      { path: ROUTES.maintenances, element: <MaintenancesPage /> },
      { path: ROUTES.maintenanceNew, element: <MaintenanceNewPage /> },
      { path: ROUTES.maintenanceAnalysis, element: <MaintenanceAnalysisPage /> },
      { path: ROUTES.maintenanceDetail, element: <MaintenanceDetailPage /> },
      { path: ROUTES.noteDetail, element: <NoteDetailPage /> },
      { path: ROUTES.maintenanceEdit, element: <MaintenanceEditPage /> },
      { path: ROUTES.inspections, element: <InspectionsPage /> },
      { path: ROUTES.inspectionPick, element: <InspectionNewPage /> },
      { path: ROUTES.inspectionDetail, element: <InspectionDetailPage /> },
      {
        path: LEGACY_ROUTES.vehicleInspection,
        element: (
          <LegacyRedirect
            to={({ inspectionId }) => routeTo.inspection(inspectionId ?? "")}
          />
        ),
      },
      { path: ROUTES.rentals, element: <RentalsPage /> },
      { path: ROUTES.rentalNew, element: <RentalNewPage /> },
      { path: ROUTES.rentalDetail, element: <RentalDetailPage /> },
      { path: ROUTES.rentalEdit, element: <RentalEditPage /> },
      { path: ROUTES.rentalStatement, element: <RentalStatementPage /> },
      { path: ROUTES.rentalContractNew, element: <RentalContractNewPage /> },
      {
        path: ROUTES.rentalAdditionalDriverNew,
        element: <AdditionalDriverNewPage />,
      },
      {
        path: ROUTES.rentalCustomerView,
        element: <RentalCustomerViewPage />,
      },
      { path: ROUTES.customers, element: <CustomersPage /> },
      { path: ROUTES.customerNew, element: <CustomerNewPage /> },
      { path: ROUTES.customerDetail, element: <CustomerDetailPage /> },
      { path: ROUTES.customerEdit, element: <CustomerEditPage /> },
      { path: ROUTES.crm, element: <CrmPage /> },
      { path: ROUTES.leadNew, element: <LeadNewPage /> },
      { path: ROUTES.crmLinks, element: <CrmLinksPage /> },
      { path: ROUTES.leadDetail, element: <LeadDetailPage /> },
      { path: ROUTES.reimbursements, element: <ReimbursementsPage /> },
      { path: ROUTES.support, element: <SupportPage /> },
      { path: ROUTES.suppliers, element: <SuppliersPage /> },
      { path: ROUTES.supplierNew, element: <SupplierNewPage /> },
      { path: ROUTES.supplierDetail, element: <SupplierDetailPage /> },
      { path: ROUTES.supplierEdit, element: <SupplierEditPage /> },
      {
        path: LEGACY_ROUTES.suppliers,
        element: (
          <LegacyRedirect
            to={({ "*": rest }) =>
              rest ? `${ROUTES.suppliers}/${rest}` : ROUTES.suppliers
            }
          />
        ),
      },
      { path: ROUTES.partners, element: <PartnersPage /> },
      { path: ROUTES.partnerNew, element: <PartnerNewPage /> },
      { path: ROUTES.partnerContract, element: <PartnerContractPage /> },
      {
        path: ROUTES.partnerContractDocument,
        element: <PartnerContractDocumentPage />,
      },
      {
        path: ROUTES.partnerContractPayout,
        element: <PartnerContractPayoutPage />,
      },
      { path: ROUTES.partnerDetail, element: <PartnerDetailPage /> },
      { path: ROUTES.partnerEdit, element: <PartnerEditPage /> },
      { path: ROUTES.documents, element: <DocumentsPage /> },
      { path: ROUTES.document, element: <DocumentPage /> },
      { path: ROUTES.plans, element: <PlansPage /> },
      { path: ROUTES.planNew, element: <PlanNewPage /> },
      { path: ROUTES.planEdit, element: <PlanEditPage /> },
      { path: ROUTES.proposals, element: <ProposalsPage /> },
      { path: ROUTES.proposalNew, element: <ProposalNewPage /> },
      { path: ROUTES.proposalDetail, element: <ProposalDetailPage /> },
      { path: ROUTES.projections, element: <ProjectionsPage /> },
      { path: ROUTES.signatures, element: <SignaturesPage /> },
      { path: ROUTES.signatureLink, element: <SignatureLinkPage /> },
      { path: ROUTES.signatureDetail, element: <SignatureDetailPage /> },
      {
        element: (
          <ModelsSectionPage
            preload={[
              ModelsContractsPage.preload,
              ModelsProposalsPage.preload,
              ModelsInspectionPage.preload,
            ]}
          />
        ),
        children: [
          { path: ROUTES.models, element: <ModelsContractsPage /> },
          { path: ROUTES.modelsProposals, element: <ModelsProposalsPage /> },
          { path: ROUTES.modelsInspection, element: <ModelsInspectionPage /> },
        ],
      },
      {
        path: ROUTES.proposalTemplateNew,
        element: <ProposalTemplateNewPage />,
      },
      {
        path: ROUTES.proposalTemplateEdit,
        element: <ProposalTemplateEditPage />,
      },
      {
        path: ROUTES.contractTemplateNew,
        element: <ContractTemplateNewPage />,
      },
      {
        path: ROUTES.contractTemplate,
        element: <ContractTemplateDetailPage />,
      },
      {
        path: ROUTES.contractTemplateEdit,
        element: <ContractTemplateEditPage />,
      },
      { path: ROUTES.users, element: <UsersPage /> },
      { path: ROUTES.userNew, element: <UserNewPage /> },
      { path: ROUTES.userDetail, element: <UserDetailPage /> },
      { path: ROUTES.userEdit, element: <UserEditPage /> },
      { path: ROUTES.company, element: <CompanyPage /> },
      { path: ROUTES.companyEdit, element: <CompanyEditPage /> },
      { path: ROUTES.aiUsage, element: <AiUsagePage /> },
      {
        element: (
          <AuditSectionPage
            preload={[AuditPage.preload, AuditGapsPage.preload]}
          />
        ),
        children: [
          { path: ROUTES.audit, element: <AuditPage /> },
          { path: ROUTES.auditGaps, element: <AuditGapsPage /> },
        ],
      },
      { path: ROUTES.aiConsent, element: <AiConsentPage /> },
      { path: ROUTES.aiAttachments, element: <AiAttachmentsPage /> },
      { path: ROUTES.aiActions, element: <AiActionsPage /> },
      { path: ROUTES.manual, element: <ManualPage /> },
      { path: ROUTES.notificationSettings, element: <NotificationSettingsPage /> },
      { path: ROUTES.asaasNotifications, element: <AsaasNotificationTemplatesPage /> },
      { path: ROUTES.cardFeeSettings, element: <CardFeeSettingsPage /> },
      { path: ROUTES.billingRules, element: <BillingRulesPage /> },
      { path: ROUTES.partnerContractNew, element: <PartnerContractNewPage /> },
      {
        path: ROUTES.partnerContractEdit,
        element: <PartnerContractEditPage />,
      },
      {
        element: (
          <IntegrationsSectionPage
            preload={[
              IntegrationsPage.preload,
              IntegrationsPermissionsPage.preload,
              IntegrationsAppsPage.preload,
              IntegrationsWhatsAppPage.preload,
            ]}
          />
        ),
        children: [
          { path: ROUTES.integrations, element: <IntegrationsPage /> },
          {
            path: ROUTES.integrationsPermissions,
            element: <IntegrationsPermissionsPage />,
          },
          { path: ROUTES.integrationsApps, element: <IntegrationsAppsPage /> },
          { path: ROUTES.integrationsWhatsApp, element: <IntegrationsWhatsAppPage /> },
        ],
      },
      {
        element: (
          <FinanceSectionPage
            preload={[
              FinancePage.preload,
              FinanceBillsPage.preload,
              FinanceDebtsPage.preload,
              FinanceStatementPage.preload,
              FinanceCardsPage.preload,
            ]}
          />
        ),
        children: [
          { path: ROUTES.finance, element: <FinancePage /> },
          { path: ROUTES.financeStatement, element: <FinanceStatementPage /> },
          { path: ROUTES.financeDebts, element: <FinanceDebtsPage /> },
          { path: ROUTES.financeBills, element: <FinanceBillsPage /> },
          { path: ROUTES.financeCards, element: <FinanceCardsPage /> },
        ],
      },
      { path: ROUTES.debtNew, element: <DebtNewPage /> },
      { path: ROUTES.debtDetail, element: <DebtDetailPage /> },
      { path: ROUTES.debtEdit, element: <DebtEditPage /> },
    ],
  },
];

/** Addresses still carrying an area prefix, on an area's own domain. */
const prefixRedirects = (["gestao", "cliente", "parceiro"] as Realm[]).flatMap(
  (realm) =>
    [REALM_PREFIX[realm], `${REALM_PREFIX[realm]}/*`].map((path) => ({
      path,
      element: <RealmPrefixRedirect realm={realm} />,
    })),
);

/**
 * An area's own domain registers only that area, without prefix (its home is
 * the root) and redirects the prefixed addresses; any other host serves every
 * area with its prefix, the root opening the staff area.
 */
function routesForHost(realm: Realm | null): RouteObject[] {
  // pistalivrelocacoes.com.br: only the published site (the backend owns the
  // rest of that domain).
  if (IS_LANDING_HOST) {
    return [
      { path: ROUTES.publicLanding, element: <PublicLandingPage /> },
      { path: "*", element: <Navigate to={ROUTES.publicLanding} replace /> },
    ];
  }
  if (realm === "gestao") return [...gestaoRoutes, ...prefixRedirects];
  if (realm === "cliente") return [...portalRoutes, ...prefixRedirects];
  if (realm === "parceiro") return [...partnerRoutes, ...prefixRedirects];
  return [
    ...gestaoRoutes,
    ...portalRoutes,
    ...partnerRoutes,
    // Elsewhere (localhost, the Vercel address) the published site is at /site.
    { path: ROUTES.publicLanding, element: <PublicLandingPage /> },
    {
      path: ROUTES.root,
      element: <Navigate to={ROUTES.dashboard} replace />,
    },
  ];
}

/** One pathless root so any route error (a page chunk gone after a deploy, a
 * render crash) lands on `RouteErrorPage` instead of the blank default. */
export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      ...routesForHost(HOST_REALM),
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
