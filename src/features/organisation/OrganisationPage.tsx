import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuthStore } from "@/store/authStore";
import { ORG_ENTITIES } from "./config";
import { EntityPanel } from "./EntityPanel";
import { OrgChartPanel } from "./OrgChartPanel";
import { VacanciesPanel } from "./VacanciesPanel";

/** Tab keys: one per structural entity, plus the two read-only views. */
const TABS = [
  ...ORG_ENTITIES.map((e) => ({ key: e.entity, label: e.label })),
  { key: "chart", label: "Org chart" },
  { key: "vacancies", label: "Vacancies" },
];

export default function OrganisationPage() {
  const canManage = useAuthStore((s) => s.hasPermission)("organisation.manage");
  const [tab, setTab] = useState<string>(TABS[0].key);

  const activeEntity = ORG_ENTITIES.find((e) => e.entity === tab);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organisation"
        description="Departments, teams, positions and the structures behind them."
      />

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors " +
              (tab === t.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground")
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeEntity && (
        <EntityPanel
          key={activeEntity.entity}
          config={activeEntity}
          canManage={canManage}
        />
      )}
      {tab === "chart" && <OrgChartPanel />}
      {tab === "vacancies" && <VacanciesPanel />}
    </div>
  );
}
