import type { Paginated } from "@/types/api";
import type { DocumentFile } from "@/types/document";

export type DebtLender = {
  id: string;
  type: "CUSTOMER" | "SUPPLIER" | "USER" | "OTHER";
  /** Snapshot: survives the registration being deleted. */
  name: string;
  customerId: string | null;
  supplierId: string | null;
  userId: string | null;
};

/** The management badge, ready-made by the API — never derive it here. */
export type DebtStatus = {
  label: string;
  variant: "success" | "destructive" | "warning" | "neutral";
};

export type DebtBalance = {
  principal: number;
  interest: number;
  total: number;
  /** Amortized (what reduced the debt). */
  paid: number;
  /** What actually left the cash (can differ by fines/discounts). */
  disbursed: number;
  surcharge: number;
  discount: number;
  outstanding: number;
  settled: boolean;
  lastPaymentAt: string | null;
  elapsedPeriods: number | null;
  /** Timestamp: interest computed up to this moment. */
  accruedUntil: string | null;
};

export type DebtListItem = {
  id: string;
  lenders: DebtLender[];
  lendersLabel: string;
  kind: "LOAN" | "FINANCING" | "OTHER";
  vehicleId: string | null;
  countsAsCost: boolean;
  principal: number;
  /** null = no interest (the period/mode/base then hold their defaults). */
  interestPercent: number | null;
  interestPeriod: "TOTAL" | "MONTHLY" | "YEARLY";
  interestMode: "SIMPLE" | "COMPOUND";
  interestBase: "PRINCIPAL" | "OUTSTANDING";
  /** Calendar dates (midnight UTC). */
  borrowedAt: string;
  dueDate: string | null;
  installments: number;
  nextDueDate: string | null;
  overdue: boolean;
  status: DebtStatus;
  monthlyCost: number;
  remainingInstallments: number;
  balance: DebtBalance;
  createdAt: string;
  /** In the list items (the detail carries the arrays themselves). */
  paymentCount?: number;
  documentCount?: number;
};

export type DebtsSummary = {
  borrowed: number;
  interest: number;
  total: number;
  paid: number;
  outstanding: number;
  count: number;
  openCount: number;
  overdueCount: number;
  overdueAmount: number;
};

export type DebtInstallment = {
  number: number;
  dueDate: string;
  amount: number;
  paid: number;
  /** What is still open on it (amount − paid, never negative; server side). */
  due: number;
  status: "PAID" | "PARTIAL" | "OVERDUE" | "OPEN";
};

export type DebtPayment = {
  id: string;
  amount: number;
  surcharge: number;
  discount: number;
  barcode: string | null;
  /** Calendar date. */
  paidAt: string;
  notes: string | null;
  /** Who logged it (null = a user since deleted). */
  createdByName: string | null;
  createdAt: string;
  documents: DocumentFile[];
};

export type DebtDetail = DebtListItem & {
  notes: string | null;
  createdByName: string | null;
  vehicle: { id: string; plate: string; label: string } | null;
  plan: DebtInstallment[];
  payments: DebtPayment[];
  documents: DocumentFile[];
};

/** A page of debts; the summary always covers ALL of them. */
export type Debts = Paginated<DebtListItem> & { summary: DebtsSummary };

export type DebtFilters = {
  page: number;
  pageSize: number;
  /** Only the debts attributed to this vehicle. */
  vehicleId?: string;
};

/** Body of POST /debts/:id/payments (dates yyyy-mm-dd). */
export type DebtPaymentInput = {
  amount: number;
  paidAt: string;
  /** The plan installment being paid: without `surcharge`, the server makes the excess the fee. */
  installment?: number;
  /** Only when the person typed it (0 included); absent = the server's split. */
  surcharge?: number;
  discount?: number;
  barcode?: string;
  notes?: string;
};

/** Body of POST /debts/preview: the terms of the draft. */
export type DebtPreviewInput = Pick<
  DebtInput,
  | "principal"
  | "interestPercent"
  | "interestPeriod"
  | "interestMode"
  | "interestBase"
  | "borrowedAt"
  | "dueDate"
  | "installments"
>;

/** The draft "as of today", by the server (same domain functions). */
export type DebtPreview = {
  elapsedPeriods: number | null;
  interest: number;
  total: number;
  perPeriod: number;
  installmentAmount: number | null;
  firstDue: string | null;
  lastDue: string | null;
};

export type DebtPaymentPreviewInput = {
  amount: number;
  /** The plan installment being paid (the server splits what passes it into fee). */
  installment?: number;
  /** Only when typed; absent = the server's split. */
  surcharge?: number;
  discount?: number;
};

/** What a payment would leave open (by the server). */
export type DebtPaymentPreview = {
  /** The fee part of the amount, as the POST will record it. */
  surcharge: number;
  /** The fee came from the rule (excess over the installment), not typed. */
  surchargeAuto: boolean;
  /** How much the amount passes the installment's open value. */
  excess: number;
  /** What is still open on the chosen installment (null = "outro valor"). */
  installmentDue: number | null;
  outstanding: number;
  amortized: number;
  remaining: number;
  settles: boolean;
  /** Would abate more than what is left: the POST refuses it. */
  exceeds: boolean;
};

/** A lender as sent: one of our records (by id) or a free name. */
export type DebtLenderInput = {
  type: DebtLender["type"];
  customerId?: string;
  supplierId?: string;
  userId?: string;
  name?: string;
};

/** Body of POST/PUT /debts (PUT replaces the whole debt). */
export type DebtInput = {
  lenders: DebtLenderInput[];
  kind: DebtListItem["kind"];
  vehicleId: string | null;
  countsAsCost: boolean;
  principal: number;
  interestPercent: number | null;
  interestPeriod: DebtListItem["interestPeriod"];
  interestMode: DebtListItem["interestMode"];
  interestBase: DebtListItem["interestBase"];
  borrowedAt: string;
  dueDate: string | null;
  installments: number;
  notes: string | null;
};
