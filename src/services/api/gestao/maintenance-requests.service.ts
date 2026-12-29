import { toQueryParams } from "@/helpers/query-params";
import { http } from "@/services/http/client";
import type {
  MaintenanceRequest,
  MaintenanceRequestFilters,
  MaintenanceRequestInput,
} from "@/types/maintenance-request";

/** "Pedidos de manutenção" (open first). Closing by a NEW maintenance goes through POST /maintenances. */
export const maintenanceRequestsService = {
  async list(filters: MaintenanceRequestFilters) {
    const { data } = await http.get<{ items: MaintenanceRequest[]; openCount: number }>(
      "/maintenance-requests",
      { params: toQueryParams(filters) },
    );
    return data;
  },
  async get(id: string) {
    const { data } = await http.get<MaintenanceRequest>(`/maintenance-requests/${id}`);
    return data;
  },
  /** Multipart: the dashboard photo goes with the request (km and photo optional). */
  async create(input: MaintenanceRequestInput) {
    const body = new FormData();
    body.append("vehicleId", input.vehicleId);
    body.append("kind", input.kind);
    body.append("description", input.description);
    if (input.mileage) body.append("mileage", String(input.mileage));
    if (input.odometerPhoto) body.append("odometerPhoto", input.odometerPhoto);
    for (const photo of input.photos) body.append("photos", photo);
    const { data } = await http.post<MaintenanceRequest>("/maintenance-requests", body);
    return data;
  },
  /** "Virou manutenção" with one that already exists (same vehicle). */
  async linkMaintenance(id: string, maintenanceId: string) {
    const { data } = await http.post<MaintenanceRequest & { copiedFiles: number }>(
      `/maintenance-requests/${id}/maintenance`,
      { maintenanceId },
    );
    return data;
  },
  async dismiss(id: string, note: string) {
    const { data } = await http.post<MaintenanceRequest>(`/maintenance-requests/${id}/dismiss`, { note });
    return data;
  },
  async reopen(id: string) {
    const { data } = await http.post<MaintenanceRequest>(`/maintenance-requests/${id}/reopen`);
    return data;
  },
  async remove(id: string) {
    await http.delete(`/maintenance-requests/${id}`);
  },
};
