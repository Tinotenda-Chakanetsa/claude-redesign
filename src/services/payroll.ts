import { apiClient } from "./apiClient";
import type {
  PayComponent,
  Paginated,
  PayrollLine,
  PayrollPeriod,
  PayrollRecord,
  PayrollRecordListItem,
  Payslip,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  status?: string;
}

type PeriodAction =
  | "generate-records"
  | "approve"
  | "mark-paid"
  | "generate-payslips"
  | "publish-payslips";

/** API access for the payroll module (spec §9.10). */
export const payrollService = {
  // --- periods ----------------------------------------------------------
  async periods(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<PayrollPeriod>>(
      "/payroll-periods/",
      { params },
    );
    return data;
  },
  async period(id: string) {
    const { data } = await apiClient.get<PayrollPeriod>(
      `/payroll-periods/${id}/`,
    );
    return data;
  },
  async createPeriod(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<PayrollPeriod>(
      "/payroll-periods/",
      payload,
    );
    return data;
  },
  async periodAction(id: string, action: PeriodAction) {
    const { data } = await apiClient.post(`/payroll-periods/${id}/${action}/`);
    return data;
  },
  async exportPeriod(id: string, format: "csv" | "xlsx") {
    const response = await apiClient.get(`/payroll-periods/${id}/export/`, {
      params: { format },
      responseType: "blob",
    });
    return response.data as Blob;
  },

  // --- pay components ---------------------------------------------------
  async components() {
    const { data } = await apiClient.get<Paginated<PayComponent>>(
      "/pay-components/",
      { params: { page_size: 200 } },
    );
    return data.results;
  },
  async createComponent(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<PayComponent>(
      "/pay-components/",
      payload,
    );
    return data;
  },

  // --- records ----------------------------------------------------------
  async records(periodId: string, page = 1) {
    const { data } = await apiClient.get<Paginated<PayrollRecordListItem>>(
      "/payroll-records/",
      { params: { period: periodId, page } },
    );
    return data;
  },
  async record(id: string) {
    const { data } = await apiClient.get<PayrollRecord>(
      `/payroll-records/${id}/`,
    );
    return data;
  },
  async recalculateRecord(id: string) {
    const { data } = await apiClient.post<PayrollRecord>(
      `/payroll-records/${id}/recalculate/`,
    );
    return data;
  },

  // --- lines ------------------------------------------------------------
  async createLine(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<PayrollLine>(
      "/payroll-lines/",
      payload,
    );
    return data;
  },
  async removeLine(id: string) {
    await apiClient.delete(`/payroll-lines/${id}/`);
  },

  // --- payslips ---------------------------------------------------------
  async myPayslips(page = 1) {
    const { data } = await apiClient.get<Paginated<Payslip>>(
      "/payslips/my-payslips/",
      { params: { page } },
    );
    return data;
  },
};
