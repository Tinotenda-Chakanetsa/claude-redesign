import { apiClient } from "./apiClient";
import type { AuditLog, Paginated } from "@/types";

export interface AuditListParams {
  search?: string;
  page?: number;
  action?: string;
  entity_type?: string;
}

/** API access for the audit-log module (read-only; spec §5). */
export const auditService = {
  async list(params: AuditListParams = {}) {
    const { data } = await apiClient.get<Paginated<AuditLog>>("/audit/logs/", {
      params,
    });
    return data;
  },
};
