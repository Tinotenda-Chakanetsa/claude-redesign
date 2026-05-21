import { apiClient } from "./apiClient";
import type {
  CaseCategory,
  CaseComment,
  HRCase,
  HRCaseListItem,
  Paginated,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  status?: string;
  priority?: string;
  category?: string;
}

/** API access for the HR helpdesk / case-management module (spec §9.22). */
export const hrCasesService = {
  // --- categories -------------------------------------------------------
  async categories(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<CaseCategory>>(
      "/case-categories/",
      { params },
    );
    return data;
  },
  async categoryOptions() {
    const { data } = await apiClient.get<Paginated<CaseCategory>>(
      "/case-categories/",
      { params: { is_active: true, page_size: 200 } },
    );
    return data.results;
  },
  async createCategory(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<CaseCategory>(
      "/case-categories/",
      payload,
    );
    return data;
  },

  // --- cases ------------------------------------------------------------
  async cases(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<HRCaseListItem>>(
      "/hr-cases/",
      { params },
    );
    return data;
  },
  async case(id: string) {
    const { data } = await apiClient.get<HRCase>(`/hr-cases/${id}/`);
    return data;
  },
  async createCase(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<HRCase>("/hr-cases/", payload);
    return data;
  },
  async assign(id: string, assignedTo: string) {
    const { data } = await apiClient.post<HRCase>(`/hr-cases/${id}/assign/`, {
      assigned_to: assignedTo,
    });
    return data;
  },
  async changeStatus(id: string, status: string) {
    const { data } = await apiClient.post<HRCase>(
      `/hr-cases/${id}/change-status/`,
      { status },
    );
    return data;
  },
  async resolve(id: string, resolutionNotes?: string) {
    const { data } = await apiClient.post<HRCase>(`/hr-cases/${id}/resolve/`, {
      resolution_notes: resolutionNotes ?? "",
    });
    return data;
  },
  async lifecycle(id: string, action: "close" | "cancel" | "reopen") {
    const { data } = await apiClient.post<HRCase>(`/hr-cases/${id}/${action}/`);
    return data;
  },

  // --- comments ---------------------------------------------------------
  async addComment(caseId: string, body: string, isInternal: boolean) {
    const { data } = await apiClient.post<CaseComment>("/case-comments/", {
      case: caseId,
      body,
      is_internal: isInternal,
    });
    return data;
  },
};
