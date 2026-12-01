/** GET /partner-contracts/:id/payout — the payout statement of a calendar month. */

export type PayoutMaintenancePayer =
  | "COMPANY"
  | "CUSTOMER_REIMBURSED"
  | "CUSTOMER_PENDING"
  | "CUSTOMER_NOT_REIMBURSED";

export type PayoutPeriodKind =
  | "PAID"
  | "LATE"
  | "PAID_LATER"
  | "UNPAID"
  | "UPCOMING"
  | "WAIVED"
  | "DISCOUNT";

/** Consecutive days in the same situation ("Pagos: 14/11 a 27/11 (14 dias)"). */
export type PartnerPayoutPeriod = {
  kind: PayoutPeriodKind;
  from: string;
  through: string;
  days: number;
  label: string;
  text: string;
};

export type PartnerPayoutRental = {
  rentalId: string;
  code: string;
  customerName: string;
  rentedDays: number;
  paidDays: number;
  latePaidDays: number;
  paidLaterDays: number;
  unpaidDays: number;
  waivedDays: number;
  discountDays: number;
  upcomingDays: number;
  received: number;
  value: number;
  periods: PartnerPayoutPeriod[];
};

export type PartnerPayoutMaintenance = {
  id: string;
  performedAt: string;
  cost: number | null;
  payer: PayoutMaintenancePayer;
  payerLabel: string;
  description: string | null;
  counted: boolean;
};

export type PartnerPayoutVehicle = {
  vehicleId: string;
  label: string;
  plate: string;
  contractDays: number;
  paidDays: number;
  latePaidDays: number;
  unpaidDays: number;
  received: number;
  gross: number;
  fee: number;
  maintenanceCost: number;
  maintenanceShare: number;
  net: number;
  rentals: PartnerPayoutRental[];
  maintenances: PartnerPayoutMaintenance[];
};

export type PartnerPayoutTotals = {
  paidDays: number;
  latePaidDays: number;
  unpaidDays: number;
  received: number;
  gross: number;
  fee: number;
  maintenanceCost: number;
  maintenanceShare: number;
  subtotal: number;
  carryIn: number;
  payout: number;
  carryOut: number;
};

export type PartnerPayoutStatement = {
  year: number;
  month: number;
  monthLabel: string;
  from: string;
  through: string;
  daysInMonth: number;
  partial: boolean;
  draft: boolean;
  mode: "SHARE" | "FIXED";
  type: "INVESTMENT" | "MANAGEMENT";
  vehicles: PartnerPayoutVehicle[];
  totals: PartnerPayoutTotals;
  rule: string;
  warnings: string[];
  summaryText: string;
};
