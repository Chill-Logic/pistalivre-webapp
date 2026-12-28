import { toQueryParams } from "@/helpers/query-params";
import { http } from "@/services/http/client";
import type { Paginated } from "@/types/api";
import type {
  CareHistory,
  Charge,
  MaintenanceRuleInput,
  RentalDetail,
  RentalFilters,
  RentalInput,
  RentalRecord,
  RentalStatus,
  RentalListItem,
  TerminationInput,
  TerminationPreview,
  TerminationResult,
} from "@/types/rental";

export const rentalsService = {
  async list(filters: RentalFilters) {
    const { data } = await http.get<Paginated<RentalListItem>>("/rentals", {
      params: toQueryParams(filters),
    });
    return data;
  },
  async get(id: string) {
    const { data } = await http.get<RentalDetail>(`/rentals/${id}`);
    return data;
  },
  async create(input: RentalInput) {
    const { data } = await http.post<RentalRecord>("/rentals", input);
    return data;
  },
  async update(id: string, input: RentalInput) {
    const { data } = await http.put<RentalRecord>(`/rentals/${id}`, input);
    return data;
  },
  async changeStatus(id: string, status: RentalStatus) {
    const { data } = await http.patch<RentalRecord>(`/rentals/${id}/status`, {
      status,
    });
    return data;
  },
  /** Caução on automatic (the next parcels go out 3 days before they are due). */
  async setCautionAutoBilling(id: string, enabled: boolean) {
    const { data } = await http.post<RentalRecord>(`/rentals/${id}/caution-auto`, { enabled });
    return data;
  },
  /** Who pays what in the upkeep: COMPANY | CUSTOMER_OIL (05/12/2026). */
  async setMaintenanceRule(id: string, input: MaintenanceRuleInput) {
    const { data } = await http.post<RentalRecord>(`/rentals/${id}/maintenance-rule`, input);
    return data;
  },
  /** Oil changes (km between them), revisions and requests, oldest first. */
  async careHistory(id: string) {
    const { data } = await http.get<CareHistory>(`/rentals/${id}/care-history`);
    return data;
  },
  /** "Registrar retirada" (activates the rental) or, active, corrects the date. */
  async registerHandover(id: string, input: { date: string }) {
    // The rental with the signature fields (handoverWarning), no documents.
    const { data } = await http.post<Omit<RentalDetail, "documents">>(
      `/rentals/${id}/handover`,
      input,
    );
    return data;
  },
  /** What terminating on `date` would do (charges to cancel, automation). */
  async terminationPreview(id: string, date: string) {
    const { data } = await http.get<TerminationPreview>(
      `/rentals/${id}/termination/preview`,
      { params: { date } },
    );
    return data;
  },
  /** Ends an ACTIVE rental early (cancels the charges due after the date). */
  async terminate(id: string, key: string, input: TerminationInput) {
    const { data } = await http.post<TerminationResult>(
      `/rentals/${id}/termination`,
      input,
      { headers: { "Idempotency-Key": key } },
    );
    return data;
  },
  async remove(id: string) {
    await http.delete(`/rentals/${id}`);
  },
  async charges(id: string) {
    const { data } = await http.get<{ items: Charge[] }>(
      `/rentals/${id}/charges`,
    );
    return data.items;
  },
};
