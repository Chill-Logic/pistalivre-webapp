import type { DocumentFile } from "@/types/document";

/** A month of the partner's account (server: core/partners/partner-account). */
export type PartnerAccountMonthStatus =
  | "RUNNING"
  | "NO_PAYOUT"
  | "OPEN"
  | "PARTIAL"
  | "PAID";

export type PartnerStatementTone = "neutral" | "success" | "warning" | "danger";

export type PartnerAccountMonth = {
  /** "AAAA-MM". */
  key: string;
  year: number;
  month: number;
  label: string;
  status: PartnerAccountMonthStatus;
  statusLabel: string;
  tone: PartnerStatementTone;
  payout: number;
  /** Only the running month: what it adds up to today. */
  runningPayout: number | null;
  /** Running month: still expected until it ends (absent on API < 1.89.0). */
  runningForecast?: number | null;
  paid: number;
  missing: number;
  dueDate: string | null;
  overdue: boolean;
  closed: boolean;
  closedAt: string | null;
  paidDays: number;
  vehicles: number;
};

export type PartnerPayoutAllocation = {
  paymentId: string;
  year: number;
  month: number;
  monthLabel: string;
  amount: number;
};

export type PartnerPayoutPayment = {
  id: string;
  paidAt: string;
  amount: number;
  /** "AAAA-MM". */
  reference: string;
  referenceLabel: string;
  notes: string | null;
  allocations: PartnerPayoutAllocation[];
  credit: number;
  closedMonths: { year: number; month: number }[];
  documents: DocumentFile[];
  /** When the partner got it on WhatsApp (absent on API < 1.97.0). */
  notifiedAt?: string | null;
};

export type PartnerAccount = {
  contract: {
    id: string;
    code: string;
    status: string;
    type: string;
    typeLabel: string;
    payoutDay: number | null;
    startDate: string;
  };
  totals: {
    payout: number;
    paid: number;
    balance: number;
    credit: number;
    openMonths: number;
    overdueMonths: number;
  };
  firstOpenMonth: { year: number; month: number } | null;
  /** Newest first. */
  months: PartnerAccountMonth[];
  /** Newest first. */
  payments: PartnerPayoutPayment[];
};

export type PartnerStatementLine = {
  /** FORECAST: not paid yet; `amount` is what it adds when paid (never in a total). */
  kind: "EARN" | "DEDUCT" | "INFO" | "FORECAST";
  description: string;
  detail: string | null;
  quantity: number | null;
  unitLabel: string | null;
  unitValue: number | null;
  /** Signed; null on INFO lines. */
  amount: number | null;
};

/** "Ajuste de <mês>": the charges of a paid month that came in later. */
export type PartnerStatementAdjustment = {
  title: string;
  rows: {
    customer: string;
    period: string | null;
    vehicle: string | null;
    detail: string | null;
    amount: number;
  }[];
  total: number;
};

/** One customer charge in the statement and what it gives the partner this month. */
export type PartnerStatementCharge = {
  period: string;
  due: string | null;
  /** Rent only (no fine nor interest). */
  amount: number;
  situation: string;
  tone: PartnerStatementTone;
  payout: number | null;
  forecast: boolean;
  note: string | null;
};

export type PartnerStatementRentalGroup = {
  customer: string;
  charges: PartnerStatementCharge[];
};

/** The month's statement, ready to draw (the same model as the PDF). */
export type PartnerStatementDocument = {
  audience: "staff" | "partner";
  company: { name: string; document: string | null };
  partner: { name: string; document: string | null };
  contract: { code: string; typeLabel: string; ruleText: string };
  month: { year: number; month: number; label: string; periodLabel: string };
  status: {
    code: PartnerAccountMonthStatus;
    label: string;
    tone: PartnerStatementTone;
    detail: string | null;
  };
  closed: { at: string } | null;
  /** The "Fechamento" field; null in the running month (absent on API < 1.89.0). */
  closingLabel?: string | null;
  draft: boolean;
  /** The month in one sentence (absent on API < 1.90.0). */
  headline?: string;
  vehicles: {
    title: string;
    plate: string;
    contractLabel: string;
    /** The customers' charges (absent on API < 1.90.0 / empty on months frozen before it: then `lines`). */
    rentals?: PartnerStatementRentalGroup[];
    lines: PartnerStatementLine[];
    subtotal: number;
    /** What the forecast charges add when paid. */
    forecast?: number;
  }[];
  /** Closed months that changed after the payout, charge by charge (absent on API < 1.91.0). */
  adjustments?: PartnerStatementAdjustment[];
  summary: { label: string; detail: string | null; amount: number; strong: boolean }[];
  payments: { paidAt: string; amount: number; total: number; notes: string | null }[];
  maintenances: {
    date: string;
    vehicle: string;
    description: string;
    /** null for the partner (who paid is not his business). */
    payerLabel: string | null;
    amount: number | null;
    counted: boolean;
  }[];
  /** The partner's expenses paid by the company in this payout's window (absent on API < 1.93.0). */
  expenses?: {
    id: string;
    date: string;
    vehicle: string;
    description: string;
    rental: string | null;
    amount: number;
  }[];
  notes: string[];
  issuedAt: string;
};

export type PartnerStatementMonthLink = { key: string; label: string };

export type PartnerStatementView = {
  key: string;
  previous: PartnerStatementMonthLink | null;
  next: PartnerStatementMonthLink | null;
  document: PartnerStatementDocument;
  receipts: { paymentId: string; paidAt: string; documents: DocumentFile[] }[];
  /** Receipts of the month's expenses (absent on API < 1.93.0). */
  expenseReceipts?: { expenseId: string; documents: DocumentFile[] }[];
  summaryText: string;
};

/** A partner's expense the company paid (IPVA paid late, a fine of his). */
export type PartnerExpense = {
  id: string;
  vehicleId: string;
  vehicle: string;
  rentalId: string | null;
  rentalCode: string | null;
  customerName: string | null;
  description: string;
  amount: number;
  /** "AAAA-MM-DD": the day the company paid. */
  paidAt: string;
  notes: string | null;
  documents: DocumentFile[];
};

export type PartnerExpenseInput = {
  vehicleId: string;
  rentalId: string | null;
  description: string;
  amount: number;
  /** "AAAA-MM-DD". */
  paidAt: string;
  notes: string | null;
};

export type PartnerPayoutInput = {
  /** "AAAA-MM": the month the payout refers to (ended). */
  month: string;
  amount: number;
  /** "AAAA-MM-DD". */
  paidAt: string;
  notes: string | null;
};

export type PartnerViewAsResponse = {
  token: string;
  expiresIn: number;
  partner: { id: string; name: string };
};

/** One line of the partner's box (newest first), with the box balance after it. */
export type PartnerSavingsMovement =
  | { kind: "SEPARATED"; id: string; date: string; amount: number; notes: string | null; balance: number }
  | { kind: "PAYOUT"; id: string; date: string; amount: number; fromBox: number; fromCash: number; balance: number };

/**
 * "Caixinha do parceiro" (gestão only): the partner's money set apart from
 * the company's cash. `toSave` = what is his and still mixed in the cash.
 */
export type PartnerSavings = {
  received: number;
  paid: number;
  owed: number;
  saved: number;
  toSave: number;
  overSaved: number;
  totalSeparated: number;
  movements: PartnerSavingsMovement[];
};

export type PartnerSavingsInput = {
  amount: number;
  /** YYYY-MM-DD */
  savedAt: string;
  notes: string | null;
};
