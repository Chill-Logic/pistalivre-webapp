import { queryKeys } from "@/constants/query-keys";

/** Burst window: a sync from Asaas fires dozens of events in a row. */
export const REALTIME_FLUSH_MS = 400;

type CacheKeys = readonly (readonly string[])[];

/**
 * What changed → caches it makes stale. The ONE map used by both the socket
 * (server events below) and the mutations (`useInvalidateImpact`), so a write
 * on this screen and the same write arriving from another tab refresh the
 * same things. Invalidation only refetches what is on screen; portal keys are
 * harmless for staff (nothing mounted there) and vice versa.
 */
export const CACHE_IMPACT = {
  /** A charge (Asaas or manual) was created, changed or removed. */
  charge: [
    queryKeys.rentals.all,
    queryKeys.customers.all,
    queryKeys.finance.all,
    queryKeys.dashboard.all,
    queryKeys.portal.all,
  ],
  invoice: [
    queryKeys.rentals.all,
    queryKeys.customers.all,
    queryKeys.finance.all,
    queryKeys.portal.all,
  ],
  maintenanceRequest: [
    queryKeys.maintenances.all,
    queryKeys.documents.all,
    queryKeys.portal.all,
  ],
  reimbursement: [
    queryKeys.reimbursements.all,
    queryKeys.rentals.all,
    queryKeys.finance.all,
    queryKeys.portal.all,
  ],
  signature: [
    queryKeys.signatures.all,
    queryKeys.documents.all,
    queryKeys.rentals.all,
    queryKeys.customers.all,
    queryKeys.portal.all,
  ],
  vehicle: [
    queryKeys.vehicles.all,
    queryKeys.rentals.all,
    queryKeys.dashboard.all,
  ],
  rental: [
    queryKeys.rentals.all,
    queryKeys.vehicles.all,
    queryKeys.customers.all,
    queryKeys.finance.all,
    queryKeys.dashboard.all,
    queryKeys.portal.all,
  ],
  customer: [queryKeys.customers.all, queryKeys.dashboard.all],
  lead: [queryKeys.crm.all, queryKeys.dashboard.all],
  transfer: [queryKeys.finance.all, queryKeys.reimbursements.all],
  bank: [queryKeys.finance.all],
  contractDraft: [queryKeys.contractDrafts.all],
  partnerContract: [queryKeys.partners.all],
  support: [queryKeys.support.all],
  notification: [queryKeys.notifications.list()],
} as const satisfies Record<string, CacheKeys>;

export type CacheImpact = keyof typeof CACHE_IMPACT;

/**
 * Every event the server emits on the socket: the `DomainEvent` catalogue in
 * the backend (`src/core/shared/domain-events.ts`) plus `notification.created`
 * (sent straight to the person's room). Keep in step with the backend: an
 * event missing here never refreshes anything. Staff receive every event; a
 * customer only the ones carrying their `customerId`.
 */
export const REALTIME_EVENTS = {
  "vehicle.created": "vehicle",
  "vehicle.status_changed": "vehicle",
  "customer.created": "customer",
  "rental.created": "rental",
  /** The periodicity in force today changed (weekly → monthly…). */
  "rental.period_changed": "rental",
  "rental.status_changed": "rental",
  "payment.created": "charge",
  "payment.updated": "charge",
  "payment.deleted": "charge",
  "signature.updated": "signature",
  "document.signed": "signature",
  "maintenance_request.created": "maintenanceRequest",
  "maintenance_request.updated": "maintenanceRequest",
  "reimbursement.created": "reimbursement",
  "reimbursement.updated": "reimbursement",
  "invoice.updated": "invoice",
  "transfer.updated": "transfer",
  /** A bank account's balance likely changed (pix received on the Inter). */
  "bank.updated": "bank",
  /** Someone (another tab, the chat, an MCP client) changed a contract under review. */
  "contract_draft.updated": "contractDraft",
  /** A lead came in from outside (site, campaign link, questionnaire, proposal). */
  "lead.created": "lead",
  /** A lead sent their data and documents (questionnaire or pre-registration). */
  "lead.documents_submitted": "lead",
  /** The assistant (chat/MCP) or a screen changed a partner contract. */
  "partner_contract.updated": "partnerContract",
  /** A WhatsApp conversation got a message or changed hands (Atendimento). */
  "support.updated": "support",
  /** A notice for this person (the server sends it only to their room). */
  "notification.created": "notification",
} as const satisfies Record<string, CacheImpact>;

export type RealtimeEvent = keyof typeof REALTIME_EVENTS;
