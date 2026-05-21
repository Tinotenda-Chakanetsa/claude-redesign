import { apiClient } from "./apiClient";
import type { LoginResponse, MeResponse } from "@/types";

export const authService = {
  async login(email: string, password: string, tenantSlug?: string) {
    const { data } = await apiClient.post<LoginResponse>("/auth/login/", {
      email,
      password,
      ...(tenantSlug ? { tenant_slug: tenantSlug } : {}),
    });
    return data;
  },

  async me() {
    const { data } = await apiClient.get<MeResponse>("/auth/me/");
    return data;
  },

  async switchTenant(tenantSlug: string) {
    const { data } = await apiClient.post("/auth/switch-tenant/", {
      tenant_slug: tenantSlug,
    });
    return data as { access: string; refresh?: string; active_tenant_id: string };
  },

  async logout(refresh: string) {
    await apiClient.post("/auth/logout/", { refresh });
  },

  async changePassword(currentPassword: string, newPassword: string) {
    await apiClient.post("/auth/password/change/", {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  async requestPasswordReset(email: string) {
    await apiClient.post("/auth/password/reset/", { email });
  },
};
