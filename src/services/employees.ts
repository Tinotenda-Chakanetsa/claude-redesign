import { apiClient } from "./apiClient";
import type { EmployeeDetail, EmployeeListItem, Paginated } from "@/types";

export interface EmployeeListParams {
  search?: string;
  page?: number;
  page_size?: number;
  employment_status?: string;
  department?: string;
}

/** API access for the employees / core-HR module. */
export const employeesService = {
  async list(params: EmployeeListParams) {
    const { data } = await apiClient.get<Paginated<EmployeeListItem>>(
      "/employees/",
      { params },
    );
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<EmployeeDetail>(`/employees/${id}/`);
    return data;
  },

  async me() {
    const { data } = await apiClient.get<EmployeeDetail>("/employees/me/");
    return data;
  },
};
