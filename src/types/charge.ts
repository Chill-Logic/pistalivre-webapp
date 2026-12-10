import type { Charge } from "@/types/rental";

/** Purposes the staff can issue (catalog key of PAYMENT_PURPOSE_LABELS). */
export type ChargePurpose =
  "CAUTION" | "RENT" | "FINE" | "DAMAGES" | "SETTLEMENT" | "CLAIM" | "OTHER";

export type ChargeMethod = "PIX" | "BOLETO";

/** Body of POST /rentals/:id/charges (dates yyyy-mm-dd). */
export type RentalChargeInput = {
  purpose: ChargePurpose;
  method: ChargeMethod;
  amount: number;
  dueDate: string;
  finePercent?: number;
  interestPercent?: number;
  /** RENT only: the day it refers to, when not the due date. */
  referenceDate?: string;
  /** OTHER only (the others get the standard description). */
  description?: string;
  /** "Emitir mesmo assim" after a DUPLICATE_RENT. */
  confirmDuplicate?: boolean; /** The payment link offers card (interest on the payer). Default: no. */
  acceptsCard?: boolean;
  /** With card: installments allowed (otherwise card at once only). */
  cardInstallments?: boolean;
  /** With card: the fees go to the customer (default true). */
  cardPassFees?: boolean;
  cardPassInstallmentFee?: boolean;
  cardPassAnticipation?: boolean;
};

export type ChargeUpdateInput = { amount: number; dueDate: string };

export type ChargeSettleInput = {
  paidValue: number;
  paidAt: string;
  notifyCustomer?: boolean;
};

export type ChargeSettlementInput = { paidValue: number; paidAt: string };

/** One line of a plan preview (deposit or installments), dates yyyy-mm-dd. */
export type ChargePlanItem = {
  label?: string;
  amount: number;
  dueDate: string;
};

/** GET /rentals/:id/charges/caution-plan: `emitted` = already charged (skipped). */
export type CautionPlanItem = ChargePlanItem & {
  label: string;
  emitted: boolean;
  /**
   * yyyy-mm-dd — when the charge actually falls due: `dueDate` (the plan's
   * date) or, on a Sunday or national holiday, the next business day (same
   * rule as the rent; the plan's date goes as "referente a").
   */
  chargeDueDate: string;
  /**
   * yyyy-mm-dd — the day the automatic caução emits it (the server's window);
   * null = it won't (already charged, or already past due).
   */
  emitOn: string | null;
};

export type InstallmentPeriodicity = "WEEKLY" | "BIWEEKLY" | "MONTHLY";

/** Drivers of GET /charges/installment-plan. */
export type InstallmentPlanParams = {
  total: number;
  count: number;
  periodicity: InstallmentPeriodicity;
  firstDueDate: string;
};

/** POST /rentals/:id/charges/caution (items = the preview with edited dates). */
export type CautionChargesInput = {
  method: ChargeMethod;
  acceptsCard?: boolean;
  /** With card: installments allowed (otherwise card at once only). */
  cardInstallments?: boolean;
  /** With card: the fees go to the customer (default true). */
  cardPassFees?: boolean;
  cardPassInstallmentFee?: boolean;
  cardPassAnticipation?: boolean;
  finePercent?: number;
  interestPercent?: number;
  items: ChargePlanItem[];
};

/** POST /rentals/:id/charges/installments (OUR installments, N charges). */
export type InstallmentChargesInput = {
  purpose: Exclude<ChargePurpose, "CAUTION">;
  method: ChargeMethod;
  acceptsCard?: boolean;
  /** With card: installments allowed (otherwise card at once only). */
  cardInstallments?: boolean;
  /** With card: the fees go to the customer (default true). */
  cardPassFees?: boolean;
  cardPassInstallmentFee?: boolean;
  cardPassAnticipation?: boolean;
  description?: string;
  finePercent?: number;
  interestPercent?: number;
  items: ChargePlanItem[];
};

/**
 * Batch result: 201 (all done or skipped as already charged) or 207 PARTIAL
 * (`failed`). Indexes are positions in the `items` that were sent.
 */
export type ChargeBatchResult = {
  code?: "PARTIAL";
  created: Charge[];
  skipped?: { index: number; dueDate: string }[];
  failed?: { index: number; code: string; message: string }[];
};

/** How a charge reads on screen — computed by the server ("hoje" em Brasília). */
export type ChargeSituation = "paid" | "partial" | "overdue" | "open";

/**
 * A pix QR as the API sends it: `expired` = can't be paid anymore (the
 * invoice can); `expiresAt` = the exact instant it lapses (ISO, with zone).
 */
export type PixQr = {
  /** Base64 PNG, without the data: prefix. */
  encodedImage: string;
  payload: string;
  expirationDate: string | null;
  expired: boolean;
  expiresAt: string | null;
};
