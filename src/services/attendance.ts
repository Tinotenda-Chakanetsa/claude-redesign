import { apiClient } from "./apiClient";
import type {
  AttendanceRecord,
  AttendanceToday,
  Paginated,
  Shift,
  Timesheet,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  status?: string;
  employee?: string;
  entry_type?: string;
  approval_status?: string;
}

/** Input for creating a manual attendance record. */
export interface ManualEntryInput {
  employee?: string;
  work_date: string;
  shift?: string;
  status: string;
  clock_in?: string;
  clock_out?: string;
  break_minutes?: number;
  notes?: string;
}

/** Input for opening a timesheet period. */
export interface TimesheetInput {
  employee?: string;
  period_start: string;
  period_end: string;
  notes?: string;
}

/** API access for the time & attendance module (spec §9.9). */
export const attendanceService = {
  // --- shifts -----------------------------------------------------------
  async shifts(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<Shift>>("/shifts/", {
      params,
    });
    return data;
  },
  async createShift(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<Shift>("/shifts/", payload);
    return data;
  },
  async updateShift(id: string, payload: Record<string, unknown>) {
    const { data } = await apiClient.patch<Shift>(`/shifts/${id}/`, payload);
    return data;
  },

  // --- attendance records ----------------------------------------------
  async records(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<AttendanceRecord>>(
      "/attendance-records/",
      { params },
    );
    return data;
  },
  async myRecords(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<AttendanceRecord>>(
      "/attendance-records/my-records/",
      { params },
    );
    return data;
  },
  async exceptions(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<AttendanceRecord>>(
      "/attendance-records/exceptions/",
      { params },
    );
    return data;
  },
  async today() {
    const { data } = await apiClient.get<AttendanceToday>(
      "/attendance-records/today/",
    );
    return data;
  },
  async clockIn(shift?: string) {
    const { data } = await apiClient.post<AttendanceRecord>(
      "/attendance-records/clock-in/",
      shift ? { shift } : {},
    );
    return data;
  },
  async clockOut() {
    const { data } = await apiClient.post<AttendanceRecord>(
      "/attendance-records/clock-out/",
      {},
    );
    return data;
  },
  async createRecord(payload: ManualEntryInput) {
    const { data } = await apiClient.post<AttendanceRecord>(
      "/attendance-records/",
      payload,
    );
    return data;
  },
  async approveRecord(id: string, note?: string) {
    const { data } = await apiClient.post<AttendanceRecord>(
      `/attendance-records/${id}/approve/`,
      { note },
    );
    return data;
  },
  async rejectRecord(id: string, note?: string) {
    const { data } = await apiClient.post<AttendanceRecord>(
      `/attendance-records/${id}/reject/`,
      { note },
    );
    return data;
  },

  // --- timesheets -------------------------------------------------------
  async timesheets(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<Timesheet>>("/timesheets/", {
      params,
    });
    return data;
  },
  async myTimesheets(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<Timesheet>>(
      "/timesheets/my-timesheets/",
      { params },
    );
    return data;
  },
  async pendingTimesheets(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<Timesheet>>(
      "/timesheets/pending-approvals/",
      { params },
    );
    return data;
  },
  async timesheet(id: string) {
    const { data } = await apiClient.get<Timesheet>(`/timesheets/${id}/`);
    return data;
  },
  async createTimesheet(payload: TimesheetInput) {
    const { data } = await apiClient.post<Timesheet>("/timesheets/", payload);
    return data;
  },
  async timesheetRecords(id: string) {
    const { data } = await apiClient.get<AttendanceRecord[]>(
      `/timesheets/${id}/records/`,
    );
    return data;
  },
  async submitTimesheet(id: string) {
    const { data } = await apiClient.post<Timesheet>(
      `/timesheets/${id}/submit/`,
      {},
    );
    return data;
  },
  async approveTimesheet(id: string, note?: string) {
    const { data } = await apiClient.post<Timesheet>(
      `/timesheets/${id}/approve/`,
      { note },
    );
    return data;
  },
  async rejectTimesheet(id: string, note?: string) {
    const { data } = await apiClient.post<Timesheet>(
      `/timesheets/${id}/reject/`,
      { note },
    );
    return data;
  },
  async markExported(id: string) {
    const { data } = await apiClient.post<Timesheet>(
      `/timesheets/${id}/mark-exported/`,
      {},
    );
    return data;
  },
  async exportTimesheet(id: string, format: "csv" | "xlsx") {
    const response = await apiClient.get(`/timesheets/${id}/export/`, {
      params: { format },
      responseType: "blob",
    });
    return response.data as Blob;
  },
};
