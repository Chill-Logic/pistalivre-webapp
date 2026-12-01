import type { DocumentFile } from "@/types/document";

export type MaintenanceRequestStatus = "OPEN" | "DONE" | "DISMISSED";
/** CUSTOMER = portal; STAFF = the screen; ASSISTANT = the Livrinho (chat, MCP, WhatsApp). */
export type MaintenanceRequestOrigin = "CUSTOMER" | "STAFF" | "ASSISTANT";

/** What someone saw the vehicle needs, not done yet ("preciso trocar o óleo"). */
export type MaintenanceRequest = {
  id: string;
  status: MaintenanceRequestStatus;
  origin: MaintenanceRequestOrigin;
  description: string;
  /** Service codes (MAINTENANCE_SERVICE_LABELS), optional. */
  services: string[];
  /** Km on the dashboard (required, with its photo). */
  mileage: number;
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
  maintenance: { id: string; performedAt: string; cost: number | null } | null;
  customerDebt: { id: string; amount: number } | null;
  /** The dashboard photo first. */
  documents: DocumentFile[];
};

export type MaintenanceRequestFilters = {
  status?: MaintenanceRequestStatus;
  vehicleId?: string;
  rentalId?: string;
  customerId?: string;
};

/** Km and the dashboard photo are required. */
export type MaintenanceRequestInput = {
  vehicleId: string;
  description: string;
  mileage: number;
  odometerPhoto: File;
  photos: File[];
};

/** The portal's view of its own requests. */
export type PortalMaintenanceRequest = {
  id: string;
  status: MaintenanceRequestStatus;
  description: string;
  mileage: number;
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  becameMaintenance: { performedAt: string } | null;
  documents: DocumentFile[];
};

export type PortalMaintenanceRequestInput = Omit<MaintenanceRequestInput, "vehicleId">;

export type MaintenanceRequestFormErrors = {
  description?: string;
  mileage?: string;
  odometerPhoto?: string;
  form?: string;
};
