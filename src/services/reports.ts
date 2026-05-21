import { apiClient } from "./apiClient";
import type {
  DashboardResponse,
  Paginated,
  ReportCatalogueItem,
  ReportRunResult,
  SavedReport,
} from "@/types";

export type DashboardAudience = "hr" | "manager" | "employee" | "executive";

/** Filters accepted by the report run / export endpoints. */
export interface ReportFilters {
  date_from?: string;
  date_to?: string;
  department?: string;
  year?: number;
}

/** API access for the reports & analytics module (spec §9.16, §9.17). */
export const reportsService = {
  async dashboard(audience: DashboardAudience) {
    const { data } = await apiClient.get<DashboardResponse>(
      "/reports/dashboard/",
      { params: { audience } },
    );
    return data;
  },

  async catalogue() {
    const { data } = await apiClient.get<{ reports: ReportCatalogueItem[] }>(
      "/reports/catalogue/",
    );
    return data.reports;
  },

  async run(report: string, filters: ReportFilters) {
    const { data } = await apiClient.get<ReportRunResult>("/reports/run/", {
      params: { report, ...filters },
    });
    return data;
  },

  async exportReport(
    report: string,
    format: "csv" | "xlsx",
    filters: ReportFilters,
  ) {
    const response = await apiClient.get("/reports/export/", {
      params: { report, format, ...filters },
      responseType: "blob",
    });
    return response.data as Blob;
  },

  // --- saved reports ----------------------------------------------------
  async savedReports() {
    const { data } = await apiClient.get<Paginated<SavedReport>>(
      "/saved-reports/",
      { params: { page_size: 200 } },
    );
    return data.results;
  },

  async createSavedReport(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<SavedReport>(
      "/saved-reports/",
      payload,
    );
    return data;
  },

  async deleteSavedReport(id: string) {
    await apiClient.delete(`/saved-reports/${id}/`);
  },
};
