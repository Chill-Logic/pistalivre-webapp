import type { CustomerStatus } from "@/types/customer";

/**
 * PENDING = goes on the next rent charge; APPLIED = already charged; NONE = no
 * fee; WAIVED = waived after the inclusion.
 */
export type AdditionalDriverFeeStatus =
  "PENDING" | "APPLIED" | "NONE" | "WAIVED";

/**
 * An additional driver of a rental: authorized to drive AND joint debtor. It
 * is a customer (pre-registration or a real one). Cannot be removed.
 */
export type AdditionalDriver = {
  id: string;
  /** yyyy-mm-dd: from when the inclusion holds. */
  startsAt: string;
  feeAmount: number;
  feeStatus: AdditionalDriverFeeStatus;
  feePaymentId: string | null;
  feeAppliedAt: string | null;
  feeWaivedAt: string | null;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    document: string;
    email: string;
    phone: string | null;
    status: CustomerStatus;
    driverLicenseValidUntil: string | null;
    cnhValid: boolean;
  } | null;
};

export type AdditionalDriverInput = {
  customerId: string;
  startsAt: string | null;
  feeAmount: number | null;
};
