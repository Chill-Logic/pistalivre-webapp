import type { PurchaseProof } from "@/types/portal";

export const NO_PROOF: PurchaseProof = { receipts: [], paymentProofs: [] };

export function appendPurchaseProof(body: FormData, proof: PurchaseProof) {
  for (const file of proof.receipts) body.append("receipt", file);
  for (const file of proof.paymentProofs) body.append("paymentProof", file);
}
