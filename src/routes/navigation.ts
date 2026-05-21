import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  Boxes,
  Bot,
  Building2,
  CalendarClock,
  ClipboardList,
  Database,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  LineChart,
  Plug,
  Receipt,
  Settings,
  ShieldCheck,
  Target,
  UserPlus,
  Users,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** RBAC codename required to see this item (omitted = always visible). */
  permission?: string;
  /** Module not yet implemented — renders a "Coming soon" page. */
  comingSoon?: boolean;
}

export interface NavGroup {
  heading: string;
  items: NavItem[];
}

/**
 * Primary navigation — adapted from the reference HR dashboard to Bunchly.
 * Modules marked `comingSoon` show a polished placeholder (per MVP scope).
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    heading: "Overview",
    items: [{ label: "Dashboard", path: "/", icon: LayoutDashboard }],
  },
  {
    heading: "People",
    items: [
      { label: "People", path: "/people", icon: Users },
      { label: "Add People", path: "/people/add", icon: UserPlus, comingSoon: true },
      { label: "Organisation", path: "/organisation", icon: Building2 },
      { label: "Recruitment", path: "/recruitment", icon: ClipboardList },
      { label: "Onboarding", path: "/onboarding", icon: UserPlus },
    ],
  },
  {
    heading: "Time & Leave",
    items: [
      { label: "Leave", path: "/leave", icon: CalendarClock },
      { label: "Time & Attendance", path: "/attendance", icon: CalendarClock },
    ],
  },
  {
    heading: "Money",
    items: [
      { label: "Payroll", path: "/payroll", icon: Banknote },
      { label: "Benefits", path: "/benefits", icon: ShieldCheck },
      {
        label: "Education Assistance",
        path: "/education-assistance",
        icon: GraduationCap,
        comingSoon: true,
      },
      { label: "Expenses", path: "/expenses", icon: Receipt, comingSoon: true },
    ],
  },
  {
    heading: "Growth",
    items: [
      { label: "Performance", path: "/performance", icon: Target },
      { label: "Learning", path: "/learning", icon: GraduationCap },
    ],
  },
  {
    heading: "Operations",
    items: [
      {
        label: "Compliance & Documents",
        path: "/documents",
        icon: FileText,
      },
      { label: "Policies", path: "/policies", icon: ShieldCheck },
      { label: "HR Cases", path: "/hr-cases", icon: LifeBuoy },
      { label: "Assets", path: "/assets", icon: Boxes },
    ],
  },
  {
    heading: "Insights",
    items: [
      { label: "Reports", path: "/reports", icon: LineChart, permission: "reports.view" },
      {
        label: "Audit Logs",
        path: "/audit-logs",
        icon: ShieldCheck,
        permission: "audit.view",
      },
    ],
  },
  {
    heading: "Configure",
    items: [
      {
        label: "Data Import",
        path: "/imports",
        icon: Database,
        permission: "imports.run",
      },
      {
        label: "Integrations",
        path: "/integrations",
        icon: Plug,
        comingSoon: true,
      },
      {
        label: "AI Assistant",
        path: "/ai-assistant",
        icon: Bot,
        comingSoon: true,
      },
      {
        label: "Organisation Settings",
        path: "/settings",
        icon: Settings,
        permission: "tenant.manage_settings",
      },
    ],
  },
];
