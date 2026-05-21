import { apiClient } from "./apiClient";
import type {
  DevelopmentPlan,
  Goal,
  Paginated,
  PerformanceReview,
  PerformanceReviewListItem,
  ReviewCycle,
  ReviewItem,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  status?: string;
  cycle?: string;
}

/** API access for the performance-management module (spec §9.18). */
export const performanceService = {
  // --- review cycles ----------------------------------------------------
  async cycles(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<ReviewCycle>>(
      "/review-cycles/",
      { params },
    );
    return data;
  },
  async cycleOptions() {
    const { data } = await apiClient.get<Paginated<ReviewCycle>>(
      "/review-cycles/",
      { params: { page_size: 200 } },
    );
    return data.results;
  },
  async createCycle(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<ReviewCycle>(
      "/review-cycles/",
      payload,
    );
    return data;
  },

  // --- goals ------------------------------------------------------------
  async goals(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<Goal>>("/goals/", { params });
    return data;
  },
  async createGoal(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<Goal>("/goals/", payload);
    return data;
  },
  async setGoalProgress(id: string, progress: number) {
    const { data } = await apiClient.post<Goal>(`/goals/${id}/progress/`, {
      progress,
    });
    return data;
  },

  // --- reviews ----------------------------------------------------------
  async reviews(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<PerformanceReviewListItem>>(
      "/performance-reviews/",
      { params },
    );
    return data;
  },
  async review(id: string) {
    const { data } = await apiClient.get<PerformanceReview>(
      `/performance-reviews/${id}/`,
    );
    return data;
  },
  async createReview(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<PerformanceReview>(
      "/performance-reviews/",
      payload,
    );
    return data;
  },
  async reviewAction(
    id: string,
    action: "submit" | "acknowledge" | "complete",
  ) {
    const { data } = await apiClient.post<PerformanceReview>(
      `/performance-reviews/${id}/${action}/`,
    );
    return data;
  },

  // --- review items -----------------------------------------------------
  async createReviewItem(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<ReviewItem>("/review-items/", payload);
    return data;
  },
  async removeReviewItem(id: string) {
    await apiClient.delete(`/review-items/${id}/`);
  },

  // --- development plans ------------------------------------------------
  async developmentPlans(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<DevelopmentPlan>>(
      "/development-plans/",
      { params },
    );
    return data;
  },
  async createDevelopmentPlan(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<DevelopmentPlan>(
      "/development-plans/",
      payload,
    );
    return data;
  },
};
