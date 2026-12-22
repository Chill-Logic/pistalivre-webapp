import type { PwaUsageFields } from "@/helpers/pwa";
import type { DocumentFile } from "@/types/document";
import type { RentalListItem } from "@/types/rental";

export type CustomerStatus = "PROSPECT" | "ACTIVE";

export type CustomerListItem = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  /** CPF as the API sends it (may be masked). */
  document: string;
  status: CustomerStatus;
  isTest: boolean;
  /** Came from a suspect lead through the site; its files are in quarantine (API 1.99.0). */
  suspect?: boolean;
  /** Has a linked Asaas customer (billing/NF ready). */
  asaasLinked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
} & PwaUsageFields;

/** A customer that exists only in Asaas (can be imported). */
export type AsaasOnlyCustomer = {
  /** Asaas id (cus_…). */
  id: string;
  name: string;
  document: string;
  email: string | null;
  phone: string | null;
};

/** Same CPF here and in Asaas, not linked yet (one click to link). */
export type AsaasReconcilable = {
  customerId: string;
  customerName: string;
  document: string;
  asaasCustomerId: string;
};

/** GET /customers/asaas-directory (Asaas down → empty lists + `error`). */
export type AsaasDirectory = {
  asaasOnly: AsaasOnlyCustomer[];
  reconcilable: AsaasReconcilable[];
  /** CPFs (digits only) present on both sides: the "Em ambos" tag. */
  inBothDocuments: string[];
  error: string | null;
};

/** The Asaas tag of a customer in the list. */
export type CustomerAsaasPresence = {
  state: "linked" | "both" | "unlinked";
  /** Asaas id to link to (same CPF there), when not linked yet. */
  linkTo: string | null;
};

export type CustomerAddress = {
  line: string | null;
  number: string | null;
  neighborhood: string | null;
  complement: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
};

export type EmergencyContact = {
  name: string | null;
  relation: string | null;
  phone: string | null;
  email: string | null;
};

/** Suspect mark, quarantined files and portal access (GET /customers/:id). */
export type CustomerSafety = {
  suspect: { at: string; reason: string | null; leadId: string | null } | null;
  trustedAt: string | null;
  /** Files hidden from every screen (sent by a suspect lead; may be malicious). */
  quarantinedFiles: number;
  portal: {
    blocked: { at: string; reason: string | null } | null;
    /** The portal only opens for whoever has a rental. */
    hasRental: boolean;
    allowed: boolean;
  };
};

export type CustomerDetail = CustomerListItem & {
  safety?: CustomerSafety;
  nationality: string | null;
  maritalStatus: string | null;
  profession: string | null;
  /** Calendar date (midnight UTC). */
  birthDate: string | null;
  rg: string | null;
  driverLicense: string | null;
  driverLicenseIssuedAt: string | null;
  driverLicenseValidUntil: string | null;
  address: CustomerAddress;
  /** Up to 5, in the order registered (the 1st was the only one before). */
  emergencyContacts: EmergencyContact[];
  asaasCustomerId: string | null;
  excludeFromMetrics: boolean;
  updatedAt: string;
  rentals: RentalListItem[];
  documents: DocumentFile[];
};

export type CustomerFilters = {
  page: number;
  pageSize: number;
  q: string;
  /** API values: "" (= all) | "active" | "prospect". */
  status: "" | "active" | "prospect";
  /** "" = real customers only (API default) | "test" | "all". */
  test: "" | "test" | "all";
  /** "" = all | "pwa" (used or downloaded the app) | "browser". */
  app: "" | "pwa" | "browser";
};

/** POST /customers/read-document: what the AI read and checks out (nothing saved). */
export type CustomerDocumentResult = {
  kind: "cnh" | "rg" | "comprovante" | "outro";
  fields: {
    name?: string;
    document?: string;
    rg?: string;
    /** AAAA-MM-DD */
    birthDate?: string;
    zip?: string;
    addressLine?: string;
    addressNumber?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
  };
  license: { number: string; issuedAt: string; validUntil: string } | null;
  /** What deserves a look (Portuguese, ready to show). */
  review: string[];
  existingCustomer: { id: string; name: string } | null;
};
