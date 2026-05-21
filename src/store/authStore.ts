import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LoginResponse, MeResponse, Membership, User } from "@/types";

interface AuthState {
  access: string | null;
  refresh: string | null;
  user: User | null;
  memberships: Membership[];
  activeTenantId: string | null;
  permissions: string[];

  setSession: (data: LoginResponse) => void;
  setMe: (data: MeResponse) => void;
  setTokens: (access: string, refresh?: string) => void;
  setActiveTenant: (tenantId: string | null) => void;
  logout: () => void;

  isAuthenticated: () => boolean;
  /** RBAC check — platform admins and tenant owners pass everything. */
  hasPermission: (code: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      access: null,
      refresh: null,
      user: null,
      memberships: [],
      activeTenantId: null,
      permissions: [],

      setSession: (data) =>
        set({
          access: data.access,
          refresh: data.refresh,
          user: data.user,
          memberships: data.memberships,
          activeTenantId: data.active_tenant_id,
        }),

      setMe: (data) =>
        set({
          user: data.user,
          memberships: data.memberships,
          activeTenantId: data.active_tenant_id,
          permissions: data.permissions,
        }),

      setTokens: (access, refresh) =>
        set((s) => ({ access, refresh: refresh ?? s.refresh })),

      setActiveTenant: (tenantId) => set({ activeTenantId: tenantId }),

      logout: () =>
        set({
          access: null,
          refresh: null,
          user: null,
          memberships: [],
          activeTenantId: null,
          permissions: [],
        }),

      isAuthenticated: () => Boolean(get().access && get().user),

      hasPermission: (code) => {
        const { permissions, user } = get();
        if (user?.is_platform_admin) return true;
        if (permissions.includes("*")) return true;
        return permissions.includes(code);
      },
    }),
    {
      name: "bunchly.auth",
      // Persist only what is needed to restore a session.
      partialize: (s) => ({
        access: s.access,
        refresh: s.refresh,
        user: s.user,
        memberships: s.memberships,
        activeTenantId: s.activeTenantId,
        permissions: s.permissions,
      }),
    },
  ),
);
