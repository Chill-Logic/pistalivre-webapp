import type { PurchaseProof, PurchaseProofErrors } from "@/types/portal";

export const NO_PROOF: PurchaseProof = { receipts: [], paymentProofs: [] };

/** Same rule as the API on a refund: both required, except the receipt a maintenance already has. */
export function purchaseProofErrors(proof: PurchaseProof, receiptOnRecord = false): PurchaseProofErrors {
  const errors: PurchaseProofErrors = {};
  if (!receiptOnRecord && proof.receipts.length === 0) errors.receipt = "Envie a nota fiscal ou o recibo";
  if (proof.paymentProofs.length === 0) errors.paymentProof = "Envie o comprovante de pagamento";
  return errors;
}

export function appendPurchaseProof(body: FormData, proof: PurchaseProof) {
  for (const file of proof.receipts) body.append("receipt", file);
  for (const file of proof.paymentProofs) body.append("paymentProof", file);
}
