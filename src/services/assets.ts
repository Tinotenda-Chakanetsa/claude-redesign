import { apiClient } from "./apiClient";
import type {
  Asset,
  AssetAssignment,
  AssetCategory,
  Paginated,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  status?: string;
  category?: string;
}

/** Input for issuing an asset to an employee. */
export interface AssignAssetInput {
  employee: string;
  issued_date?: string;
  due_return_date?: string;
  issue_condition?: string;
  notes?: string;
}

/** API access for the asset-management module (spec §9.23). */
export const assetsService = {
  // --- categories -------------------------------------------------------
  async categories(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<AssetCategory>>(
      "/asset-categories/",
      { params },
    );
    return data;
  },
  async categoryOptions() {
    const { data } = await apiClient.get<Paginated<AssetCategory>>(
      "/asset-categories/",
      { params: { is_active: true, page_size: 200 } },
    );
    return data.results;
  },
  async createCategory(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<AssetCategory>(
      "/asset-categories/",
      payload,
    );
    return data;
  },

  // --- assets -----------------------------------------------------------
  async assets(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<Asset>>("/assets/", {
      params,
    });
    return data;
  },
  async createAsset(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<Asset>("/assets/", payload);
    return data;
  },
  async assign(assetId: string, input: AssignAssetInput) {
    const { data } = await apiClient.post<AssetAssignment>(
      `/assets/${assetId}/assign/`,
      input,
    );
    return data;
  },

  // --- assignments ------------------------------------------------------
  async assignments(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<AssetAssignment>>(
      "/asset-assignments/",
      { params },
    );
    return data;
  },
  async returnAsset(
    id: string,
    input: { return_condition?: string; returned_date?: string; notes?: string },
  ) {
    const { data } = await apiClient.post<AssetAssignment>(
      `/asset-assignments/${id}/return/`,
      input,
    );
    return data;
  },
  async reportLost(id: string, notes?: string) {
    const { data } = await apiClient.post<AssetAssignment>(
      `/asset-assignments/${id}/report-lost/`,
      { notes },
    );
    return data;
  },
};
