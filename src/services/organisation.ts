import { apiClient } from "./apiClient";
import type { OrgChartNode, Paginated } from "@/types";

/** The seven structural entity collections, by API path segment. */
export type OrgEntity =
  | "departments"
  | "teams"
  | "positions"
  | "job-titles"
  | "grades"
  | "locations"
  | "cost-centres";

/** A structural record — fields vary by entity, all carry an id. */
export type OrgRecord = { id: string } & Record<string, unknown>;

const base = "/organisation";

/** API access for the organisation-structure module (spec §9.2). */
export const organisationService = {
  /** Paginated list for tables. */
  async list(entity: OrgEntity, params: Record<string, unknown> = {}) {
    const { data } = await apiClient.get<Paginated<OrgRecord>>(
      `${base}/${entity}/`,
      { params },
    );
    return data;
  },

  /** All active records — for reference dropdowns. */
  async options(entity: OrgEntity) {
    const { data } = await apiClient.get<Paginated<OrgRecord>>(
      `${base}/${entity}/`,
      { params: { page_size: 200, ordering: "name" } },
    );
    return data.results;
  },

  async create(entity: OrgEntity, payload: Record<string, unknown>) {
    const { data } = await apiClient.post<OrgRecord>(
      `${base}/${entity}/`,
      payload,
    );
    return data;
  },

  async update(entity: OrgEntity, id: string, payload: Record<string, unknown>) {
    const { data } = await apiClient.patch<OrgRecord>(
      `${base}/${entity}/${id}/`,
      payload,
    );
    return data;
  },

  async remove(entity: OrgEntity, id: string) {
    await apiClient.delete(`${base}/${entity}/${id}/`);
  },

  async chart() {
    const { data } = await apiClient.get<{ tree: OrgChartNode[] }>(
      `${base}/departments/chart/`,
    );
    return data.tree;
  },

  async vacantPositions(page = 1) {
    const { data } = await apiClient.get<Paginated<OrgRecord>>(
      `${base}/positions/vacant/`,
      { params: { page } },
    );
    return data;
  },
};
