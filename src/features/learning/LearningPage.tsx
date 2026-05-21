import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { GraduationCap, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { learningService } from "@/services/learning";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type {
  EmployeeSkill,
  Skill,
  TrainingCourse,
  TrainingRecordListItem,
} from "@/types";
import { CourseFormModal } from "./CourseFormModal";
import { SkillFormModal } from "./SkillFormModal";
import { EmployeeSkillFormModal } from "./EmployeeSkillFormModal";
import { AssignCourseModal } from "./AssignCourseModal";
import { TrainingRecordModal } from "./TrainingRecordModal";
import { RECORD_STATUS_OPTIONS, fmtDate, recordStatusTone } from "./labels";

type Tab = "courses" | "records" | "skills" | "employee-skills";

const TABS: [Tab, string][] = [
  ["courses", "Courses"],
  ["records", "Training records"],
  ["skills", "Skills"],
  ["employee-skills", "Employee skills"],
];

export default function LearningPage() {
  const canManage = useAuthStore((s) => s.hasPermission)("learning.manage");

  const [tab, setTab] = useState<Tab>("courses");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<Tab | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
    setStatus("");
  }, [tab]);
  useEffect(() => setPage(1), [status]);

  const coursesQuery = useQuery({
    queryKey: ["learning", "courses", page],
    queryFn: () => learningService.courses({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "courses",
  });
  const recordsQuery = useQuery({
    queryKey: ["learning", "records", { status, page }],
    queryFn: () => learningService.records({ status: status || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "records",
  });
  const skillsQuery = useQuery({
    queryKey: ["learning", "skills", page],
    queryFn: () => learningService.skills({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "skills",
  });
  const empSkillsQuery = useQuery({
    queryKey: ["learning", "employee-skills", page],
    queryFn: () => learningService.employeeSkills({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "employee-skills",
  });

  const courseColumns: Column<TrainingCourse>[] = [
    { key: "name", header: "Course", render: (c) => c.name },
    { key: "code", header: "Code", render: (c) => c.code },
    { key: "category", header: "Category", render: (c) => c.category_display },
    { key: "mode", header: "Delivery", render: (c) => c.delivery_mode_display },
    {
      key: "compliance",
      header: "Compliance",
      render: (c) => (c.is_compliance ? <Badge tone="info">Compliance</Badge> : "—"),
    },
    {
      key: "active",
      header: "Status",
      render: (c) => (
        <Badge tone={c.is_active ? "success" : "neutral"}>
          {c.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const recordColumns: Column<TrainingRecordListItem>[] = [
    { key: "course", header: "Course", render: (r) => r.course_name },
    { key: "employee", header: "Employee", render: (r) => r.employee_name },
    { key: "due", header: "Due date", render: (r) => fmtDate(r.due_date) },
    {
      key: "completed",
      header: "Completed",
      render: (r) => fmtDate(r.completed_date),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={recordStatusTone(r.status)}>{r.status_display}</Badge>
      ),
    },
  ];

  const skillColumns: Column<Skill>[] = [
    { key: "name", header: "Skill", render: (s) => s.name },
    { key: "category", header: "Category", render: (s) => s.category || "—" },
    {
      key: "active",
      header: "Status",
      render: (s) => (
        <Badge tone={s.is_active ? "success" : "neutral"}>
          {s.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const empSkillColumns: Column<EmployeeSkill>[] = [
    { key: "employee", header: "Employee", render: (s) => s.employee_name },
    { key: "skill", header: "Skill", render: (s) => s.skill_name },
    {
      key: "proficiency",
      header: "Proficiency",
      render: (s) => <Badge tone="info">{s.proficiency_display}</Badge>,
    },
  ];

  const pageData =
    tab === "courses"
      ? coursesQuery.data
      : tab === "records"
        ? recordsQuery.data
        : tab === "skills"
          ? skillsQuery.data
          : empSkillsQuery.data;
  const totalPages = pageData?.total_pages ?? 1;

  const newLabel: Record<Tab, string> = {
    courses: "New course",
    records: "Assign course",
    skills: "New skill",
    "employee-skills": "Record skill",
  };

  function refetchActive() {
    if (tab === "courses") coursesQuery.refetch();
    else if (tab === "records") recordsQuery.refetch();
    else if (tab === "skills") skillsQuery.refetch();
    else empSkillsQuery.refetch();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Learning"
        description="Training courses, records, certifications and skills."
        action={
          canManage ? (
            <Button onClick={() => setModal(tab)}>
              <Plus className="h-4 w-4" />
              {newLabel[tab]}
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          <div className="flex gap-1 overflow-x-auto border-b border-border">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={
                  "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors " +
                  (tab === key
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground")
                }
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "records" && (
            <div className="w-44">
              <Select
                options={RECORD_STATUS_OPTIONS}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
          )}

          {tab === "courses" &&
            (coursesQuery.isError ? (
              <EmptyState
                icon={GraduationCap}
                title="Could not load courses"
                description={getErrorMessage(coursesQuery.error)}
              />
            ) : (
              <DataTable
                columns={courseColumns}
                rows={coursesQuery.data?.results ?? []}
                rowKey={(c) => c.id}
                loading={coursesQuery.isLoading}
                empty={
                  <EmptyState
                    icon={GraduationCap}
                    title="No courses yet"
                    description="Build the training catalogue."
                  />
                }
              />
            ))}

          {tab === "records" &&
            (recordsQuery.isError ? (
              <EmptyState
                icon={GraduationCap}
                title="Could not load training records"
                description={getErrorMessage(recordsQuery.error)}
              />
            ) : (
              <DataTable
                columns={recordColumns}
                rows={recordsQuery.data?.results ?? []}
                rowKey={(r) => r.id}
                loading={recordsQuery.isLoading}
                onRowClick={(r) => setRecordId(r.id)}
                empty={
                  <EmptyState
                    icon={GraduationCap}
                    title="No training records"
                    description="Assign a course to create training records."
                  />
                }
              />
            ))}

          {tab === "skills" &&
            (skillsQuery.isError ? (
              <EmptyState
                icon={GraduationCap}
                title="Could not load skills"
                description={getErrorMessage(skillsQuery.error)}
              />
            ) : (
              <DataTable
                columns={skillColumns}
                rows={skillsQuery.data?.results ?? []}
                rowKey={(s) => s.id}
                loading={skillsQuery.isLoading}
                empty={
                  <EmptyState
                    icon={GraduationCap}
                    title="No skills yet"
                    description="Create the skills catalogue."
                  />
                }
              />
            ))}

          {tab === "employee-skills" &&
            (empSkillsQuery.isError ? (
              <EmptyState
                icon={GraduationCap}
                title="Could not load employee skills"
                description={getErrorMessage(empSkillsQuery.error)}
              />
            ) : (
              <DataTable
                columns={empSkillColumns}
                rows={empSkillsQuery.data?.results ?? []}
                rowKey={(s) => s.id}
                loading={empSkillsQuery.isLoading}
                empty={
                  <EmptyState
                    icon={GraduationCap}
                    title="No employee skills recorded"
                    description="Record the skills your people hold."
                  />
                }
              />
            ))}

          {pageData && pageData.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {pageData.count} record{pageData.count === 1 ? "" : "s"} · page{" "}
                {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      <CourseFormModal
        open={modal === "courses"}
        onClose={() => setModal(null)}
        onSuccess={refetchActive}
      />
      <AssignCourseModal
        open={modal === "records"}
        onClose={() => setModal(null)}
        onSuccess={refetchActive}
      />
      <SkillFormModal
        open={modal === "skills"}
        onClose={() => setModal(null)}
        onSuccess={refetchActive}
      />
      <EmployeeSkillFormModal
        open={modal === "employee-skills"}
        onClose={() => setModal(null)}
        onSuccess={refetchActive}
      />
      <TrainingRecordModal
        recordId={recordId}
        canManage={canManage}
        onClose={() => setRecordId(null)}
        onChanged={() => recordsQuery.refetch()}
      />
    </div>
  );
}
