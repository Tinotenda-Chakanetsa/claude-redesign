import { apiClient } from "./apiClient";
import type {
  EmployeeSkill,
  Paginated,
  Skill,
  TrainingCourse,
  TrainingRecord,
  TrainingRecordListItem,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  status?: string;
  category?: string;
}

/** Input for completing a training record. */
export interface CompleteRecordInput {
  score?: number;
  certificate_number?: string;
  completed_date?: string;
}

/** API access for the learning & development module (spec §9.19). */
export const learningService = {
  // --- courses ----------------------------------------------------------
  async courses(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<TrainingCourse>>(
      "/training-courses/",
      { params },
    );
    return data;
  },
  async courseOptions() {
    const { data } = await apiClient.get<Paginated<TrainingCourse>>(
      "/training-courses/",
      { params: { is_active: true, page_size: 200 } },
    );
    return data.results;
  },
  async createCourse(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<TrainingCourse>(
      "/training-courses/",
      payload,
    );
    return data;
  },

  // --- training records -------------------------------------------------
  async records(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<TrainingRecordListItem>>(
      "/training-records/",
      { params },
    );
    return data;
  },
  async record(id: string) {
    const { data } = await apiClient.get<TrainingRecord>(
      `/training-records/${id}/`,
    );
    return data;
  },
  async assign(course: string, employees: string[], dueDate?: string) {
    const { data } = await apiClient.post("/training-records/assign/", {
      course,
      employees,
      due_date: dueDate ?? null,
    });
    return data;
  },
  async startRecord(id: string) {
    const { data } = await apiClient.post<TrainingRecord>(
      `/training-records/${id}/start/`,
    );
    return data;
  },
  async completeRecord(id: string, input: CompleteRecordInput) {
    const { data } = await apiClient.post<TrainingRecord>(
      `/training-records/${id}/complete/`,
      input,
    );
    return data;
  },
  async cancelRecord(id: string) {
    const { data } = await apiClient.post<TrainingRecord>(
      `/training-records/${id}/cancel/`,
    );
    return data;
  },

  // --- skills -----------------------------------------------------------
  async skills(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<Skill>>("/skills/", {
      params,
    });
    return data;
  },
  async skillOptions() {
    const { data } = await apiClient.get<Paginated<Skill>>("/skills/", {
      params: { is_active: true, page_size: 200 },
    });
    return data.results;
  },
  async createSkill(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<Skill>("/skills/", payload);
    return data;
  },

  // --- employee skills --------------------------------------------------
  async employeeSkills(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<EmployeeSkill>>(
      "/employee-skills/",
      { params },
    );
    return data;
  },
  async createEmployeeSkill(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<EmployeeSkill>(
      "/employee-skills/",
      payload,
    );
    return data;
  },
};
