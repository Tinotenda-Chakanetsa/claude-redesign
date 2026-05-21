import { apiClient } from "./apiClient";
import type { ImportBatch, ImportBatchListItem, Paginated } from "@/types";

export interface ListParams {
  page?: number;
  entity_type?: string;
  status?: string;
}

export interface ImportEntity {
  key: string;
  label: string;
  columns: string[];
  required: string[];
  help: Record<string, string>;
}

/** API access for the data-import module (spec §9.14). */
export const importsService = {
  async list(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<ImportBatchListItem>>(
      "/imports/",
      { params },
    );
    return data;
  },
  async get(id: string) {
    const { data } = await apiClient.get<ImportBatch>(`/imports/${id}/`);
    return data;
  },
  async destroy(id: string) {
    await apiClient.delete(`/imports/${id}/`);
  },
  async entityTypes() {
    const { data } = await apiClient.get<{ entities: ImportEntity[] }>(
      "/imports/entity-types/",
    );
    return data.entities;
  },
  async downloadTemplate(entityType: string) {
    const response = await apiClient.get("/imports/template/", {
      params: { entity_type: entityType },
      responseType: "blob",
    });
    return response.data as Blob;
  },
  async validate(entityType: string, file: File) {
    const form = new FormData();
    form.append("entity_type", entityType);
    form.append("file", file);
    const { data } = await apiClient.post<ImportBatch>(
      "/imports/validate/",
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },
  async commit(id: string, file: File) {
    const form = new FormData();
    form.append("file", file);
    const { data } = await apiClient.post<ImportBatch>(
      `/imports/${id}/commit/`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },
};
