import type { DocumentFile } from "@/types/document";
import type { ReimbursementStatus } from "@/types/portal";

export type MaintenanceRequestStatus = "OPEN" | "DONE" | "DISMISSED";
/**
 * PREVENTIVE = the km revision is coming (he warns, we schedule); CORRECTIVE =
 * something broke. Null on requests made before 05/12/2026.
 */
export type MaintenanceRequestKind = "PREVENTIVE" | "CORRECTIVE";
/** CUSTOMER = portal; STAFF = the screen; ASSISTANT = the Livrinho (chat, MCP, WhatsApp). */
export type MaintenanceRequestOrigin = "CUSTOMER" | "STAFF" | "ASSISTANT";

/** What someone saw the vehicle needs, not done yet ("preciso trocar o óleo"). */
export type MaintenanceRequest = {
  id: string;
  status: MaintenanceRequestStatus;
  origin: MaintenanceRequestOrigin;
  kind: MaintenanceRequestKind | null;
  description: string;
  /** Service codes (MAINTENANCE_SERVICE_LABELS), optional. */
  services: string[];
  /** Km on the dashboard (null = not informed). */
  mileage: number | null;
  createdAt: string;
  vehicle: { id: string; plate: string; label: string };
  /** The rental running when it was asked (= the customer). */
  rental: { id: string; code: string } | null;
  customer: { id: string; name: string } | null;
  requestedByName: string | null;
  resolvedByName: string | null;
  resolvedAt: string | null;
  /** The dismissal reason. */
  resolutionNote: string | null;
  maintenance: {
    id: string;
    performedAt: string;
    cost: number | null;
    /** The customer paid it: he charges us (refund), not the reverse. */
    paidByCustomer: boolean;
    /** His refund for it (latest), if he asked. */
    reimbursement: { id: string; status: ReimbursementStatus; amount: number } | null;
  } | null;
  customerDebt: { id: string; amount: number } | null;
  /** The dashboard photo first. */
  documents: DocumentFile[];
};

export type MaintenanceRequestFilters = {
  status?: MaintenanceRequestStatus;
  kind?: MaintenanceRequestKind;
  vehicleId?: string;
  rentalId?: string;
  customerId?: string;
};

/** Km and the dashboard photo are optional. */
export type MaintenanceRequestInput = {
  vehicleId: string;
  kind: MaintenanceRequestKind;
  description: string;
  mileage?: number;
  odometerPhoto?: File;
  photos: File[];
};

/** The portal's view of its own requests. */
export type PortalMaintenanceRequest = {
  id: string;
  status: MaintenanceRequestStatus;
  kind: MaintenanceRequestKind | null;
  description: string;
  mileage: number | null;
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  becameMaintenance: {
    performedAt: string;
    paidByCustomer: boolean;
    reimbursementStatus: ReimbursementStatus | null;
  } | null;
  documents: DocumentFile[];
};

export type PortalMaintenanceRequestInput = Omit<MaintenanceRequestInput, "vehicleId">;

export type MaintenanceRequestFormErrors = {
  kind?: string;
  description?: string;
  mileage?: string;
  odometerPhoto?: string;
  form?: string;
};
