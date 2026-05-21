import { apiClient } from "./apiClient";
import type {
  Candidate,
  CandidateListItem,
  Interview,
  JobPosting,
  JobRequisition,
  Offer,
  Paginated,
} from "@/types";

export interface ListParams {
  search?: string;
  page?: number;
  page_size?: number;
  status?: string;
  stage?: string;
  posting?: string;
}

/** API access for the recruitment / ATS module (spec §9.5). */
export const recruitmentService = {
  // --- requisitions -----------------------------------------------------
  async requisitions(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<JobRequisition>>(
      "/job-requisitions/",
      { params },
    );
    return data;
  },
  async requisitionOptions() {
    const { data } = await apiClient.get<Paginated<JobRequisition>>(
      "/job-requisitions/",
      { params: { page_size: 200 } },
    );
    return data.results;
  },
  async createRequisition(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<JobRequisition>(
      "/job-requisitions/",
      payload,
    );
    return data;
  },
  async approveRequisition(id: string) {
    const { data } = await apiClient.post<JobRequisition>(
      `/job-requisitions/${id}/approve/`,
    );
    return data;
  },

  // --- postings ---------------------------------------------------------
  async postings(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<JobPosting>>(
      "/job-postings/",
      { params },
    );
    return data;
  },
  async postingOptions() {
    const { data } = await apiClient.get<Paginated<JobPosting>>(
      "/job-postings/",
      { params: { page_size: 200 } },
    );
    return data.results;
  },
  async createPosting(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<JobPosting>(
      "/job-postings/",
      payload,
    );
    return data;
  },

  // --- candidates -------------------------------------------------------
  async candidates(params: ListParams = {}) {
    const { data } = await apiClient.get<Paginated<CandidateListItem>>(
      "/candidates/",
      { params },
    );
    return data;
  },
  async candidate(id: string) {
    const { data } = await apiClient.get<Candidate>(`/candidates/${id}/`);
    return data;
  },
  async createCandidate(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<Candidate>("/candidates/", payload);
    return data;
  },
  async advanceCandidate(id: string, stage: string, reason?: string) {
    const { data } = await apiClient.post<Candidate>(
      `/candidates/${id}/advance/`,
      { stage, reason },
    );
    return data;
  },
  async convertCandidate(id: string) {
    const { data } = await apiClient.post(`/candidates/${id}/convert/`);
    return data;
  },

  // --- interviews -------------------------------------------------------
  async createInterview(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<Interview>("/interviews/", payload);
    return data;
  },
  async scoreInterview(id: string, score: number, feedback?: string) {
    const { data } = await apiClient.post<Interview>(
      `/interviews/${id}/score/`,
      { score, feedback },
    );
    return data;
  },

  // --- offers -----------------------------------------------------------
  async createOffer(payload: Record<string, unknown>) {
    const { data } = await apiClient.post<Offer>("/offers/", payload);
    return data;
  },
  async offerAction(
    id: string,
    action: "submit" | "approve" | "send" | "accept" | "decline" | "withdraw",
  ) {
    const { data } = await apiClient.post<Offer>(`/offers/${id}/${action}/`);
    return data;
  },
};
