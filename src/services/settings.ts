import { apiClient } from "./apiClient";
import type { Paginated, SystemSetting } from "@/types";

/** API access for the system-settings module (spec §15). */
export const settingsService = {
  async list() {
    const { data } = await apiClient.get<Paginated<SystemSetting>>(
      "/system-settings/",
      { params: { page_size: 200, ordering: "group" } },
    );
    return data.results;
  },

  async update(id: string, value: string) {
    const { data } = await apiClient.patch<SystemSetting>(
      `/system-settings/${id}/`,
      { value },
    );
    return data;
  },

  async seedDefaults() {
    const { data } = await apiClient.post<{ created: number }>(
      "/system-settings/seed-defaults/",
    );
    return data;
  },
};
