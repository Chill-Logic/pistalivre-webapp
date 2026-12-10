import { rethrowBlobError } from "@/helpers/api-error";
import { http } from "@/services/http/client";
import type {
  PartnerAccount,
  PartnerStatementView,
} from "@/types/partner-statement";

const enc = encodeURIComponent;

/** The partner's own statement (partner Bearer; only his contracts). */
export const partnerAreaStatementService = {
  async account(contractId: string) {
    const { data } = await http.get<PartnerAccount>(
      `/partner/contracts/${enc(contractId)}/account`,
    );
    return data;
  },
  async statement(contractId: string, month: string | null) {
    const { data } = await http.get<PartnerStatementView>(
      `/partner/contracts/${enc(contractId)}/statement`,
      { params: month ? { month } : undefined },
    );
    return data;
  },
  async statementPdf(contractId: string, month: string) {
    const { data } = await http.get<Blob>(
      `/partner/contracts/${enc(contractId)}/statement/pdf`,
      { params: { month }, responseType: "blob" },
    ).catch(rethrowBlobError);
    return data;
  },
  /** A payout receipt (the file). */
  async receipt(contractId: string, paymentId: string, documentId: string) {
    const { data } = await http.get<Blob>(
      `/partner/contracts/${enc(contractId)}/payouts/${enc(paymentId)}/documents/${enc(documentId)}`,
      { responseType: "blob" },
    ).catch(rethrowBlobError);
    return data;
  },
};
