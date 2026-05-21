import { apiClient } from "./apiClient";
import type {
  Paginated,
  Policy,
  PolicyAssignment,
  PolicyVersion,
} from "@/types";

export interface PolicyListParams {
  page?: number;
  search?: string;
  category?: string;
  is_active?: boolean;
}

export interface AssignmentListParams {
  page?: number;
  policy?: string;
  employee?: string;
  status?: "pending" | "acknowledged";
}

/** API access for the policies module (spec §9.24). */
export const policiesService = {
  // --- catalogue --------------------------------------------------------
  async list(params: PolicyListParams = {}) {
    const { data } = await apiClient.get<Paginated<Policy>>("/policies/", {
      params,
    });
    return data;
  },
  async get(id: string) {
    const { data } = await apiClient.get<Policy>(`/policies/${id}/`);
    return data;
  },
  async create(payload: Partial<Policy>) {
    const { data } = await apiClient.post<Policy>("/policies/", payload);
    return data;
  },
  async update(id: string, payload: Partial<Policy>) {
    const { data } = await apiClient.patch<Policy>(`/policies/${id}/`, payload);
    return data;
  },
  async bulkAssign(
    policyId: string,
    employees: string[],
    dueDate?: string | null,
  ) {
    const { data } = await apiClient.post<{ assigned: number }>(
      `/policies/${policyId}/bulk-assign/`,
      { employees, due_date: dueDate || null },
    );
    return data;
  },

  // --- versions ---------------------------------------------------------
  async listVersions(policyId: string) {
    const { data } = await apiClient.get<Paginated<PolicyVersion>>(
      "/policy-versions/",
      { params: { policy: policyId, page_size: 50 } },
    );
    return data.results;
  },
  async createVersion(payload: {
    policy: string;
    version: string;
    effective_date?: string | null;
    change_summary?: string;
    document?: File | null;
  }) {
    // Use multipart if a file is attached, otherwise JSON.
    if (payload.document) {
      const form = new FormData();
      form.append("policy", payload.policy);
      form.append("version", payload.version);
      if (payload.effective_date) form.append("effective_date", payload.effective_date);
      if (payload.change_summary) form.append("change_summary", payload.change_summary);
      form.append("document", payload.document);
      const { data } = await apiClient.post<PolicyVersion>(
        "/policy-versions/",
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data;
    }
    const { data } = await apiClient.post<PolicyVersion>(
      "/policy-versions/",
      {
        policy: payload.policy,
        version: payload.version,
        effective_date: payload.effective_date || null,
        change_summary: payload.change_summary || "",
      },
    );
    return data;
  },
  async publishVersion(versionId: string) {
    const { data } = await apiClient.post<PolicyVersion>(
      `/policy-versions/${versionId}/publish/`,
    );
    return data;
  },

  // --- assignments ------------------------------------------------------
  async assignments(params: AssignmentListParams = {}) {
    const { data } = await apiClient.get<Paginated<PolicyAssignment>>(
      "/policy-assignments/",
      { params },
    );
    return data;
  },
  async myAssignments(params: AssignmentListParams = {}) {
    const { data } = await apiClient.get<Paginated<PolicyAssignment>>(
      "/policy-assignments/my-assignments/",
      { params },
    );
    return data;
  },
  async acknowledge(id: string, comment = "") {
    const { data } = await apiClient.post<PolicyAssignment>(
      `/policy-assignments/${id}/acknowledge/`,
      { comment },
    );
    return data;
  },
};
