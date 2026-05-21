import { apiClient } from "./apiClient";
import type {
  LeaveBalance,
  LeaveRequest,
  LeaveRequestListItem,
  LeaveType,
  Paginated,
} from "@/types";

export interface LeaveRequestListParams {
  search?: string;
  page?: number;
  status?: string;
  leave_type?: string;
  employee?: string;
}

/** Payload for drafting a new leave request. */
export interface LeaveRequestInput {
  leave_type: string;
  start_date: string;
  end_date: string;
  start_portion: string;
  end_portion: string;
  reason?: string;
  contact_during_leave?: string;
}

/** API access for the leave & absence module (spec §9.8). */
export const leaveService = {
  // --- leave types ------------------------------------------------------
  async types() {
    const { data } = await apiClient.get<Paginated<LeaveType>>("/leave-types/", {
      params: { is_active: true, page_size: 100 },
    });
    return data.results;
  },

  // --- requests ---------------------------------------------------------
  async list(params: LeaveRequestListParams) {
    const { data } = await apiClient.get<Paginated<LeaveRequestListItem>>(
      "/leave-requests/",
      { params },
    );
    return data;
  },

  async mine(params: { page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<LeaveRequestListItem>>(
      "/leave-requests/mine/",
      { params },
    );
    return data;
  },

  async pendingApprovals(params: { page?: number } = {}) {
    const { data } = await apiClient.get<Paginated<LeaveRequestListItem>>(
      "/leave-requests/pending-approvals/",
      { params },
    );
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<LeaveRequest>(`/leave-requests/${id}/`);
    return data;
  },

  async create(payload: LeaveRequestInput) {
    const { data } = await apiClient.post<LeaveRequest>(
      "/leave-requests/",
      payload,
    );
    return data;
  },

  async update(id: string, payload: Partial<LeaveRequestInput>) {
    const { data } = await apiClient.patch<LeaveRequest>(
      `/leave-requests/${id}/`,
      payload,
    );
    return data;
  },

  // --- lifecycle actions ------------------------------------------------
  async submit(id: string) {
    const { data } = await apiClient.post<LeaveRequest>(
      `/leave-requests/${id}/submit/`,
    );
    return data;
  },

  async approve(id: string, comments?: string) {
    const { data } = await apiClient.post<LeaveRequest>(
      `/leave-requests/${id}/approve/`,
      { comments },
    );
    return data;
  },

  async reject(id: string, comments?: string) {
    const { data } = await apiClient.post<LeaveRequest>(
      `/leave-requests/${id}/reject/`,
      { comments },
    );
    return data;
  },

  async cancel(id: string) {
    const { data } = await apiClient.post<LeaveRequest>(
      `/leave-requests/${id}/cancel/`,
    );
    return data;
  },

  // --- balances ---------------------------------------------------------
  async myBalances(year?: number) {
    const { data } = await apiClient.get<LeaveBalance[]>(
      "/leave-balances/my-balances/",
      { params: year ? { year } : undefined },
    );
    return data;
  },
};
