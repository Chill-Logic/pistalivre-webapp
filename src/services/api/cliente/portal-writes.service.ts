import { appendInspectionFields } from "@/helpers/inspection";
import { http } from "@/services/http/client";
import type { DocumentFile } from "@/types/document";
import type {
  PortalMaintenanceRequest,
  PortalMaintenanceRequestInput,
} from "@/types/maintenance-request";
import type {
  InspectionRequirements,
  InspectionSubmitInput,
  MaintenanceReportInput,
  OilChangeInput,
  ReimbursementRequestInput,
} from "@/types/portal";

/**
 * What the renter records: refund requests, maintenance paid out of pocket
 * and inspections. Files go as multipart; a maintenance or an inspection is
 * one event, so all its files go in the same request.
 */
/** Multipart: the dashboard photo goes with the request (both required). */
function toReimbursementForm(input: ReimbursementRequestInput) {
  const body = new FormData();
  body.append("rentalId", input.rentalId);
  body.append("walletMethodId", input.walletMethodId);
  body.append("reason", input.reason);
  if (input.amount !== undefined) body.append("amount", String(input.amount));
  if (input.maintenanceId) body.append("maintenanceId", input.maintenanceId);
  body.append("mileage", String(input.mileage));
  body.append("odometerPhoto", input.odometerPhoto);
  return body;
}

export const portalWritesService = {
  async requestReimbursement(input: ReimbursementRequestInput) {
    const { data } = await http.post<{
      id: string;
      status: string;
      amount: number;
    }>("/me/reimbursements", toReimbursementForm(input));
    return data;
  },
  /** One file per request, only while the request is pending. */
  async attachReimbursementReceipt(id: string, file: File) {
    const body = new FormData();
    body.append("file", file);
    await http.post(`/me/reimbursements/${id}/documents`, body);
  },
  /** "Envio concluído": every receipt is up, the team can be told. */
  async submitReimbursement(id: string) {
    await http.post(`/me/reimbursements/${id}/submit`);
  },
  /** Description, cost, date and the receipts (≥ 1) in one request. */
  async reportMaintenance(rentalId: string, input: MaintenanceReportInput) {
    const body = new FormData();
    body.append("description", input.description);
    body.append("cost", String(input.cost));
    if (input.performedAt) body.append("performedAt", input.performedAt);
    if (input.maintenanceRequestId) {
      body.append("maintenanceRequestId", input.maintenanceRequestId);
    }
    if (input.mileage) body.append("mileage", String(input.mileage));
    if (input.odometerPhoto) body.append("odometerPhoto", input.odometerPhoto);
    for (const file of input.files) body.append("files", file);
    const { data } = await http.post<{ id: string }>(
      `/me/rentals/${rentalId}/maintenances`,
      body,
    );
    return data;
  },
  /**
   * One more file on a maintenance the renter registered (e.g. the receipt
   * a refused refund missed). One file per request; the kind is required.
   */
  async attachMaintenanceDocument(
    rentalId: string,
    maintenanceId: string,
    file: File,
    categoryId: string,
  ) {
    const body = new FormData();
    body.append("categoryId", categoryId);
    body.append("file", file);
    const { data } = await http.post<DocumentFile>(
      `/me/rentals/${rentalId}/maintenances/${maintenanceId}/documents`,
      body,
    );
    return data;
  },
  /** "Registrar troca de óleo" (rule CUSTOMER_OIL): km + dashboard photo required. */
  async registerOilChange(rentalId: string, input: OilChangeInput) {
    const body = new FormData();
    body.append("mileage", String(input.mileage));
    body.append("odometerPhoto", input.odometerPhoto);
    if (input.performedAt) body.append("performedAt", input.performedAt);
    for (const file of input.files) body.append("files", file);
    const { data } = await http.post<{ id: string }>(
      `/me/rentals/${rentalId}/oil-changes`,
      body,
    );
    return data;
  },
  /** "Pedir manutenção": km and the dashboard photo are required. */
  async requestMaintenance(rentalId: string, input: PortalMaintenanceRequestInput) {
    const body = new FormData();
    body.append("kind", input.kind);
    body.append("description", input.description);
    body.append("mileage", String(input.mileage));
    body.append("odometerPhoto", input.odometerPhoto);
    for (const photo of input.photos) body.append("photos", photo);
    const { data } = await http.post<{ id: string }>(
      `/me/rentals/${rentalId}/maintenance-requests`,
      body,
    );
    return data;
  },
  async maintenanceRequests(rentalId: string) {
    const { data } = await http.get<{ items: PortalMaintenanceRequest[] }>(
      `/me/rentals/${rentalId}/maintenance-requests`,
    );
    return data.items;
  },
  async inspectionRequirements(rentalId: string) {
    const { data } = await http.get<InspectionRequirements>(
      `/me/rentals/${rentalId}/inspections/requirements`,
    );
    return data;
  },
  /** One request: photos as `photo_<key>`, OK checks as `check_<key>`. */
  async sendInspection(rentalId: string, input: InspectionSubmitInput) {
    const body = appendInspectionFields(new FormData(), input);
    const { data } = await http.post<{ id: string }>(
      `/me/rentals/${rentalId}/inspections`,
      body,
    );
    return data;
  },
  /** Only one the renter made on this rental. */
  async deleteInspection(rentalId: string, inspectionId: string) {
    await http.delete(`/me/rentals/${rentalId}/inspections/${inspectionId}`);
  },
};
