import { http } from "@/services/http/client";
import type {
  ApproveReimbursementResult,
  MarkReimbursementPaidInput,
  ReimbursementApprovalLink,
  ReimbursementMaintenanceCandidates,
  RejectReimbursementInput,
  StaffReimbursements,
} from "@/types/staff-reimbursement";
import type { WhatsAppNoticeResult } from "@/types/whatsapp-notice";

/**
 * Review queue: approve (saying which maintenance it pays), reject, and
 * "paid outside". All are records: the pix is sent by hand in Asaas/the
 * bank — money never leaves through the system (owner's call).
 */
export const reimbursementsService = {
  async list() {
    const { data } = await http.get<StaffReimbursements>("/reimbursements");
    return data;
  },
  async maintenanceCandidates(id: string) {
    const { data } = await http.get<ReimbursementMaintenanceCandidates>(
      `/reimbursements/${id}/maintenance-candidates`,
    );
    return data;
  },
  /** `maintenanceRequestId`: the open request the customer paid for (closes with it). */
  /** `paid` = "Já paguei por fora": approved and paid in the same write on the server. */
  async approve(
    id: string,
    link: ReimbursementApprovalLink,
    maintenanceRequestId?: string,
    paid?: MarkReimbursementPaidInput | null,
  ) {
    const { data } = await http.post<ApproveReimbursementResult>(
      `/reimbursements/${id}/approve`,
      { link, ...(maintenanceRequestId ? { maintenanceRequestId } : {}), ...(paid ? { paid } : {}) },
    );
    return data;
  },
  async reject(id: string, input: RejectReimbursementInput) {
    await http.post(`/reimbursements/${id}/reject`, input);
  },
  async markPaid(id: string, input: MarkReimbursementPaidInput) {
    await http.post(`/reimbursements/${id}/paid`, input);
  },
  /** Tells the customer on WhatsApp that it was paid (value + receipts). 409 not paid / no phone; 502 WhatsApp failed. */
  async notify(id: string) {
    const { data } = await http.post<WhatsAppNoticeResult>(
      `/reimbursements/${id}/notify`,
    );
    return data;
  },
};
