import { rethrowBlobError } from "@/helpers/api-error";
import { http } from "@/services/http/client";
import type {
  PartnerAccount,
  PartnerExpense,
  PartnerExpenseInput,
  PartnerPayoutInput,
  PartnerStatementView,
  PartnerViewAsResponse,
} from "@/types/partner-statement";

const enc = encodeURIComponent;

/**
 * The partner's statement on the staff side: the account (every month, open
 * and paid payouts), one month's statement (+ PDF), recording a payout paid
 * OUTSIDE the system and "Ver como o parceiro". The system never pays.
 */
export const partnerStatementService = {
  async account(contractId: string) {
    const { data } = await http.get<PartnerAccount>(
      `/partner-contracts/${enc(contractId)}/account`,
    );
    return data;
  },
  /** month "AAAA-MM"; empty = the oldest open month (or the last ended). */
  async statement(contractId: string, month: string | null) {
    const { data } = await http.get<PartnerStatementView>(
      `/partner-contracts/${enc(contractId)}/statement`,
      { params: month ? { month } : undefined },
    );
    return data;
  },
  async statementPdf(contractId: string, month: string) {
    const { data } = await http.get<Blob>(
      `/partner-contracts/${enc(contractId)}/statement/pdf`,
      { params: { month }, responseType: "blob" },
    ).catch(rethrowBlobError);
    return data;
  },
  /** 201 {id, closedMonths}: closes the ended months up to `month`. */
  async registerPayout(contractId: string, input: PartnerPayoutInput) {
    const { data } = await http.post<{
      id: string;
      closedMonths: { year: number; month: number }[];
    }>(`/partner-contracts/${enc(contractId)}/payouts`, input);
    return data;
  },
  /** 204; the months it closed reopen. 409 if a later month is closed. */
  async deletePayout(contractId: string, paymentId: string) {
    await http.delete(
      `/partner-contracts/${enc(contractId)}/payouts/${enc(paymentId)}`,
    );
  },
  /** The partner's expenses the company paid, newest first. */
  async expenses(contractId: string) {
    const { data } = await http.get<{ items: PartnerExpense[] }>(
      `/partner-contracts/${enc(contractId)}/expenses`,
    );
    return data.items;
  },
  async createExpense(contractId: string, input: PartnerExpenseInput) {
    const { data } = await http.post<PartnerExpense>(
      `/partner-contracts/${enc(contractId)}/expenses`,
      input,
    );
    return data;
  },
  async updateExpense(
    contractId: string,
    expenseId: string,
    input: PartnerExpenseInput,
  ) {
    const { data } = await http.put<PartnerExpense>(
      `/partner-contracts/${enc(contractId)}/expenses/${enc(expenseId)}`,
      input,
    );
    return data;
  },
  /** 204; its receipts go too. */
  async deleteExpense(contractId: string, expenseId: string) {
    await http.delete(
      `/partner-contracts/${enc(contractId)}/expenses/${enc(expenseId)}`,
    );
  },
  /** ADMIN: a read-only, 2-hour partner token. */
  async viewAs(partnerId: string) {
    const { data } = await http.post<PartnerViewAsResponse>(
      `/partners/${enc(partnerId)}/view-as`,
    );
    return data;
  },
};
