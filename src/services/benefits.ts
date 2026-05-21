import { apiClient } from "./apiClient";
import type {
  BenefitType,
  EmployeeBenefit,
  EmployeeBenefitListItem,
  Paginated,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  status?: string;
  category?: string;
}

type EnrolmentAction = "approve" | "decline" | "suspend" | "resume" | "terminate";

/** API access for the benefits-administration module (spec §9.11). */
export const benefitsService = {
  // --- benefit types ----------------------------------------------------
  async types(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<BenefitType>>(
      "/benefit-types/",
      { params },
    );
    return data;
  },
  async typeOptions() {
    const { data } = await apiClient.get<Paginated<BenefitType>>(
      "/benefit-types/",
      { params: { is_active: true, page_size: 200 } },
    );
    return data.results;
  },
  async createType(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<BenefitType>(
      "/benefit-types/",
      payload,
    );
    return data;
  },

  // --- enrolments -------------------------------------------------------
  async enrolments(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<EmployeeBenefitListItem>>(
      "/employee-benefits/",
      { params },
    );
    return data;
  },
  async myBenefits(page = 1) {
    const { data } = await apiClient.get<Paginated<EmployeeBenefitListItem>>(
      "/employee-benefits/my-benefits/",
      { params: { page } },
    );
    return data;
  },
  async enrolment(id: string) {
    const { data } = await apiClient.get<EmployeeBenefit>(
      `/employee-benefits/${id}/`,
    );
    return data;
  },
  async enrol(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<EmployeeBenefit>(
      "/employee-benefits/",
      payload,
    );
    return data;
  },
  async enrolmentAction(id: string, action: EnrolmentAction, note?: string) {
    const { data } = await apiClient.post<EmployeeBenefit>(
      `/employee-benefits/${id}/${action}/`,
      note ? { note } : {},
    );
    return data;
  },
};
