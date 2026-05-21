import { apiClient } from "./apiClient";
import type {
  Document,
  DocumentCategory,
  DocumentDownload,
  DocumentListItem,
  Paginated,
} from "@/types";

export interface DocumentListParams {
  search?: string;
  page?: number;
  status?: string;
  category?: string;
  employee?: string;
}

/** Fields for a new document upload (sent as multipart form data). */
export interface DocumentUploadInput {
  employee: string;
  category: string;
  title: string;
  description?: string;
  issue_date?: string;
  expiry_date?: string;
  is_confidential?: boolean;
  file: File;
}

const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

/** API access for the document-management module (spec §9.13). */
export const documentsService = {
  // --- categories -------------------------------------------------------
  async categories() {
    const { data } = await apiClient.get<Paginated<DocumentCategory>>(
      "/document-categories/",
      { params: { is_active: true, page_size: 100 } },
    );
    return data.results;
  },

  // --- documents --------------------------------------------------------
  async list(params: DocumentListParams) {
    const { data } = await apiClient.get<Paginated<DocumentListItem>>(
      "/documents/",
      { params },
    );
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<Document>(`/documents/${id}/`);
    return data;
  },

  async upload(input: DocumentUploadInput) {
    const form = new FormData();
    form.append("employee", input.employee);
    form.append("category", input.category);
    form.append("title", input.title);
    if (input.description) form.append("description", input.description);
    if (input.issue_date) form.append("issue_date", input.issue_date);
    if (input.expiry_date) form.append("expiry_date", input.expiry_date);
    form.append("is_confidential", String(input.is_confidential ?? false));
    form.append("file", input.file);
    const { data } = await apiClient.post<Document>(
      "/documents/",
      form,
      MULTIPART,
    );
    return data;
  },

  async uploadVersion(id: string, file: File, notes?: string) {
    const form = new FormData();
    form.append("file", file);
    if (notes) form.append("notes", notes);
    const { data } = await apiClient.post<Document>(
      `/documents/${id}/upload-version/`,
      form,
      MULTIPART,
    );
    return data;
  },

  async download(id: string, version?: number) {
    const { data } = await apiClient.get<DocumentDownload>(
      `/documents/${id}/download/`,
      { params: version ? { version } : undefined },
    );
    return data;
  },

  // --- approval ---------------------------------------------------------
  async approve(id: string, note?: string) {
    const { data } = await apiClient.post<Document>(
      `/documents/${id}/approve/`,
      { note },
    );
    return data;
  },

  async reject(id: string, note?: string) {
    const { data } = await apiClient.post<Document>(
      `/documents/${id}/reject/`,
      { note },
    );
    return data;
  },

  async remove(id: string) {
    await apiClient.delete(`/documents/${id}/`);
  },
};
