import { apiClient } from "./apiClient";
import type {
  ChecklistTaskTemplate,
  ChecklistTemplate,
  OnboardingDashboard,
  OnboardingProgramme,
  OnboardingProgrammeListItem,
  OnboardingTask,
  Paginated,
} from "@/types";

export interface ProgrammeListParams {
  page?: number;
  programme_type?: string;
  status?: string;
}

/** API access for the onboarding / offboarding module (spec §9.6, §9.7). */
export const onboardingService = {
  // --- checklist templates ---------------------------------------------
  async templates() {
    const { data } = await apiClient.get<Paginated<ChecklistTemplate>>(
      "/checklist-templates/",
      { params: { page_size: 100 } },
    );
    return data.results;
  },
  async createTemplate(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<ChecklistTemplate>(
      "/checklist-templates/",
      payload,
    );
    return data;
  },
  async createTaskTemplate(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<ChecklistTaskTemplate>(
      "/checklist-task-templates/",
      payload,
    );
    return data;
  },
  async removeTaskTemplate(id: string) {
    await apiClient.delete(`/checklist-task-templates/${id}/`);
  },

  // --- programmes -------------------------------------------------------
  async programmes(params: ProgrammeListParams = {}) {
    const { data } = await apiClient.get<Paginated<OnboardingProgrammeListItem>>(
      "/onboarding-programmes/",
      { params },
    );
    return data;
  },
  async programme(id: string) {
    const { data } = await apiClient.get<OnboardingProgramme>(
      `/onboarding-programmes/${id}/`,
    );
    return data;
  },
  async startProgramme(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<OnboardingProgramme>(
      "/onboarding-programmes/",
      payload,
    );
    return data;
  },
  async cancelProgramme(id: string) {
    const { data } = await apiClient.post<OnboardingProgramme>(
      `/onboarding-programmes/${id}/cancel/`,
    );
    return data;
  },

  // --- tasks ------------------------------------------------------------
  async setTaskStatus(id: string, status: string, notes?: string) {
    const { data } = await apiClient.post<OnboardingTask>(
      `/onboarding-tasks/${id}/set-status/`,
      { status, notes },
    );
    return data;
  },

  // --- dashboard --------------------------------------------------------
  async dashboard() {
    const { data } = await apiClient.get<OnboardingDashboard>(
      "/onboarding/dashboard/",
    );
    return data;
  },
};
