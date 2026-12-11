import type { Currency } from "@/types/currency";
import type { DocumentFile } from "@/types/document";

/**
 * IN_CONTRACTING / RESERVED: a rental before the signature, without / with a
 * payment already in (the rental flow sets them; a signed rental = RENTED).
 */
export type VehicleStatus =
  | "AVAILABLE"
  | "IN_CONTRACTING"
  | "RESERVED"
  | "RENTED"
  | "MAINTENANCE"
  | "INACTIVE";

type Ref = { id: string; name: string };
type SluggedRef = Ref & { slug: string };

export type VehicleType = SluggedRef;

export type ActiveRental = {
  id: string;
  code: string;
  customer: Ref;
};

/** A partner on the vehicle's papers; null = the company. */
export type VehiclePartnerRef = { partnerId: string; name: string };

export type Vehicle = {
  id: string;
  plate: string;
  type: VehicleType;
  brand: Ref;
  model: Ref;
  year: number;
  category: SluggedRef;
  color: string | null;
  chassis: string;
  renavam: string;
  status: VehicleStatus;
  /** Latest reading across inspections and maintenances. */
  currentMileage: number | null;
  /** A bigger km the customer typed on a request still open (not checked yet). */
  reportedMileage: ReportedMileage | null;
  activeRental: ActiveRental | null;
  /** In whose name the document is (null = the company). */
  titleHolder: VehiclePartnerRef | null;
  /** Whose vehicle it is (null = the company). */
  owner: VehiclePartnerRef | null;
  createdAt: string;
  updatedAt: string;
};

export type VehicleDetail = Vehicle & {
  documents: DocumentFile[];
  /** Fixed costs ("Custos fixos", VEHICLE scope) linked to this vehicle. */
  suppliers?: VehicleSupplierLink[];
};

/** A fixed cost linked to a vehicle, with the amount PER vehicle. */
export type VehicleSupplierLink = {
  linkId: string;
  supplier: Ref;
  /** In `currency` (the cost's). */
  monthlyAmount: number;
  currency: Currency;
  /** In reais (null = no rate yet). */
  monthlyAmountBrl: number | null;
  active: boolean;
};

export type VehicleFormOptions = {
  types: VehicleType[];
  categories: (SluggedRef & { typeId: string })[];
  brands: Ref[];
  models: (Ref & { brandId: string })[];
  years: number[];
  /** "Preencher pelo documento" is available (AI integration on Anthropic). */
  readDocument: boolean;
};

/** Fields worth comparing with the paper after the AI read it. */
export type VehicleDocumentReview =
  "plate" | "renavam" | "chassis" | "model" | "year" | "type" | "category";

/** Who is on the document: the company, a registered partner, or neither. */
export type VehicleDocumentHolder =
  | { kind: "company" }
  | { kind: "partner"; partnerId: string; name: string }
  | { kind: "unknown"; name: string; document: string };

/** Answer of POST /vehicles/read-document: nothing saved, the form prefills. */
export type VehicleDocumentResult = {
  /** Empty string = not read. */
  fields: {
    plate: string;
    renavam: string;
    chassis: string;
    color: string;
    /** Vehicle type and category of the system, when they matched. */
    typeSlug: string;
    categoryId: string | null;
    catalogItemId: string | null;
    brand: string;
    model: string;
    year: number | null;
  };
  /** As printed (shown when the catalogue didn't match). */
  document: {
    brandModel: string;
    manufactureYear: number | null;
    modelYear: number | null;
    /** ESPÉCIE / TIPO ("PASSAGEIRO MOTOCICLETA"). */
    speciesType: string;
  };
  titleHolder: VehicleDocumentHolder | null;
  review: VehicleDocumentReview[];
};

/** Body of POST/PUT /vehicles. Brand and model go by NAME (find-or-create). */
export type VehicleInput = {
  plate: string;
  brand: string;
  model: string;
  year: number;
  categoryId: string;
  color: string | null;
  chassis: string;
  renavam: string;
  /** null = the company. */
  titleHolderPartnerId: string | null;
  /** null = the company. */
  ownerPartnerId: string | null;
};

export type VehicleFilters = {
  page: number;
  pageSize: number;
  q: string;
  type: string;
  status: VehicleStatus | "";
  /** "company" or a partner id; absent = any owner. */
  owner?: string;
};

/** Body of POST/PUT /vehicles and PATCH /vehicles/:id/status: no `documents`. */
export type VehicleWrite = Omit<VehicleDetail, "documents">;

export type ReportedMileage = {
  mileage: number;
  at: string;
  source: "REIMBURSEMENT" | "MAINTENANCE_REQUEST";
};
