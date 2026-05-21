import { apiClient } from "./apiClient";
import type {
  ContractTemplate,
  ContractTemplateTokens,
  EmploymentContract,
  Paginated,
} from "@/types";

export interface ContractCreateInput {
  employee: string;
  contract_type: string;
  status?: string;
  reference?: string;
  job_title?: string;
  start_date: string;
  end_date?: string | null;
  signed_date?: string | null;
  notes?: string;
}

/** API access for the employment-contract module (spec §9.1 + §9.7). */
export const contractsService = {
  async list(employeeId?: string) {
    const params = employeeId ? { employee: employeeId, page_size: 50 } : {};
    const { data } = await apiClient.get<Paginated<EmploymentContract>>(
      "/contracts/",
      { params },
    );
    return data.results;
  },
  async create(payload: ContractCreateInput) {
    const { data } = await apiClient.post<EmploymentContract>(
      "/contracts/",
      payload,
    );
    return data;
  },
  /**
   * Render a contract as a .docx file and trigger a browser download.
   * Overrides are optional template-field overrides (e.g. witness_name).
   * Pass ``template_id`` to mail-merge into a specific tenant template;
   * omit to use the tenant default (or the built-in fallback).
   */
  async generate(id: string, overrides: Record<string, unknown> = {}) {
    const response = await apiClient.post(
      `/contracts/${id}/generate/`,
      overrides,
      { responseType: "blob" },
    );
    const blob = response.data as Blob;
    const dispositionHeader = response.headers["content-disposition"] as
      | string
      | undefined;
    const filename =
      dispositionHeader?.match(/filename="?([^";]+)"?/)?.[1] ??
      "contract.docx";
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  // --- Tenant contract templates --------------------------------------
  async listTemplates() {
    const { data } = await apiClient.get<Paginated<ContractTemplate>>(
      "/contract-templates/",
      { params: { page_size: 50 } },
    );
    return data.results;
  },
  async uploadTemplate(payload: {
    name: string;
    code: string;
    description?: string;
    file: File;
    is_default?: boolean;
  }) {
    const form = new FormData();
    form.append("name", payload.name);
    form.append("code", payload.code);
    if (payload.description) form.append("description", payload.description);
    form.append("template_file", payload.file);
    form.append("is_default", String(Boolean(payload.is_default)));
    // DRF's BooleanField coerces missing-in-multipart to False, ignoring the
    // model default=True. Send it explicitly so the upload lands active.
    form.append("is_active", "true");
    const { data } = await apiClient.post<ContractTemplate>(
      "/contract-templates/",
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },
  async updateTemplate(id: string, payload: Partial<ContractTemplate>) {
    const { data } = await apiClient.patch<ContractTemplate>(
      `/contract-templates/${id}/`,
      payload,
    );
    return data;
  },
  async deleteTemplate(id: string) {
    await apiClient.delete(`/contract-templates/${id}/`);
  },
  async placeholders() {
    const { data } = await apiClient.get<{ placeholders: string[] }>(
      "/contract-templates/placeholders/",
    );
    return data.placeholders;
  },
  /**
   * Classify a template's placeholders into auto-filled (from system
   * context) vs manual (HR must supply at generation time).
   */
  async getTokens(templateId: string) {
    const { data } = await apiClient.get<ContractTemplateTokens>(
      `/contract-templates/${templateId}/tokens/`,
    );
    return data;
  },
};
