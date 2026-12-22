import { toQueryParams } from "@/helpers/query-params";
import { http } from "@/services/http/client";
import type { Paginated } from "@/types/api";
import type { LicenseInput, LicenseStatus } from "@/types/contract";
import type {
  AsaasDirectory,
  CustomerDetail,
  CustomerDocumentResult,
  CustomerFilters,
  CustomerListItem,
} from "@/types/customer";
import type { CustomerInput, CustomerSaveResult } from "@/types/customer-input";

export const customersService = {
  async list(filters: CustomerFilters) {
    const { data } = await http.get<Paginated<CustomerListItem>>("/customers", {
      params: toQueryParams(filters),
    });
    return data;
  },
  /** Also upserts the customer in Asaas (complete profile, needed for NF). */
  async create(input: CustomerInput) {
    const { data } = await http.post<CustomerSaveResult>("/customers", input);
    return data;
  },
  async update(id: string, input: CustomerInput) {
    const { data } = await http.put<CustomerSaveResult>(
      `/customers/${id}`,
      input,
    );
    return data;
  },
  async remove(id: string) {
    await http.delete(`/customers/${id}`);
  },
  async get(id: string) {
    const { data } = await http.get<CustomerDetail>(`/customers/${id}`);
    return data;
  },
  /** ADMIN: trust a suspect customer — the mark goes and the quarantined files come back. */
  async trust(id: string) {
    const { data } = await http.post<{ released: number }>(`/customers/${id}/trust`);
    return data;
  },
  /** Suspends (or lifts) the customer's portal access; open sessions fall at once. */
  async setPortalBlocked(id: string, blocked: boolean, reason?: string | null) {
    if (blocked) await http.post(`/customers/${id}/portal-block`, { reason: reason ?? null });
    else await http.delete(`/customers/${id}/portal-block`);
  },
  /** Read-through of the Asaas customers, matched by CPF. */
  async asaasDirectory() {
    const { data } = await http.get<AsaasDirectory>(
      "/customers/asaas-directory",
    );
    return data;
  },
  /** Links to the same person (same CPF) in Asaas; another CPF → 422. */
  async linkAsaas(id: string, asaasCustomerId: string) {
    const { data } = await http.post<CustomerDetail>(
      `/customers/${id}/asaas-link`,
      { asaasCustomerId },
    );
    return data;
  },
  /** "Vincular ao Asaas": finds by CPF or creates there, with the full profile. */
  async syncAsaas(id: string) {
    const { data } = await http.post<CustomerDetail>(`/customers/${id}/asaas-sync`);
    return data;
  },
  /** Creates a linked stub from an "only in Asaas" customer (CPF here → 409). */
  async importFromAsaas(asaasCustomerId: string) {
    const { data } = await http.post<CustomerDetail>(
      "/customers/import-from-asaas",
      { asaasCustomerId },
    );
    return data;
  },
  /** Whether "Preencher pelo documento" is available (AI on Anthropic). */
  async readDocumentEnabled() {
    const { data } = await http.get<{ enabled: boolean }>(
      "/customers/read-document",
    );
    return data.enabled;
  },
  /** The AI reads a CNH, RG or proof of residence. Saves nothing. */
  async readDocument(file: File) {
    const body = new FormData();
    body.append("file", file);
    const { data } = await http.post<CustomerDocumentResult>(
      "/customers/read-document",
      body,
      { timeout: 120_000 },
    );
    return data;
  },
  /** Only the CNH (asked when generating a contract; nothing goes to Asaas). */
  async saveLicense(id: string, input: LicenseInput) {
    const { data } = await http.put<LicenseStatus>(
      `/customers/${id}/cnh`,
      input,
    );
    return data;
  },
};
