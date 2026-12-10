import { http } from "@/services/http/client";
import type {
  AdditionalDriver,
  AdditionalDriverInput,
} from "@/types/additional-driver";

/** The rental's additional drivers (joint debtors). No removal, on purpose. */
export const additionalDriversService = {
  async list(rentalId: string) {
    const { data } = await http.get<AdditionalDriver[]>(
      `/rentals/${rentalId}/additional-drivers`,
    );
    return data;
  },
  /** Waives a pending fee (it goes on no charge). */
  async waiveFee(rentalId: string, driverId: string) {
    const { data } = await http.post<AdditionalDriver[]>(
      `/rentals/${rentalId}/additional-drivers/${driverId}/waive-fee`,
    );
    return data;
  },
  /**
   * `warning`: the driver went in but the contract draft was not redone
   * (server's `X-Warning` header).
   */
  async add(rentalId: string, input: AdditionalDriverInput) {
    const { data, headers } = await http.post<AdditionalDriver[]>(
      `/rentals/${rentalId}/additional-drivers`,
      input,
    );
    const raw = headers["x-warning"] as string | undefined;
    return { list: data, warning: raw ? decodeURIComponent(raw) : null };
  },
};
