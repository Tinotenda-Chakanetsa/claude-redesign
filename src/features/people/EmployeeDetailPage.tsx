import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, UserX } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import type { EmployeeDetail } from "@/types";
import { humanise, statusTone } from "./labels";
import { ContractsPanel } from "./ContractsPanel";

/** A label / value pair within a detail section. */
function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
      </CardBody>
    </Card>
  );
}

function fmtDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function EmployeeDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["employee", id],
    queryFn: () => employeesService.get(id),
    enabled: Boolean(id),
  });

  if (isLoading) return <PageLoader label="Loading employee…" />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/people")}>
          <ArrowLeft className="h-4 w-4" />
          Back to People
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={UserX}
              title="Employee not available"
              description={getErrorMessage(error, "This record could not be loaded.")}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const e: EmployeeDetail = data;
  const initials =
    `${e.first_name?.[0] ?? ""}${e.last_name?.[0] ?? ""}`.toUpperCase() || "?";
  const showSalary = e.current_salary !== undefined;

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/people")}>
        <ArrowLeft className="h-4 w-4" />
        Back to People
      </Button>

      {/* Identity header */}
      <Card>
        <CardBody className="flex flex-wrap items-center gap-4 pt-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-lg font-semibold text-primary">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold">{e.full_name}</h1>
              <Badge tone={statusTone(e.employment_status)}>
                {humanise(e.employment_status)}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {e.job_title_name ?? "No job title"}
              {e.department_name ? ` · ${e.department_name}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              {e.employee_number}
              {e.work_email ? ` · ${e.work_email}` : ""}
            </p>
          </div>
        </CardBody>
      </Card>

      <Section title="Personal details">
        <Field label="First name" value={e.first_name} />
        <Field label="Last name" value={e.last_name} />
        <Field label="Preferred name" value={e.preferred_name} />
        <Field label="Gender" value={humanise(e.gender)} />
        <Field label="Date of birth" value={fmtDate(e.date_of_birth)} />
        <Field label="Marital status" value={humanise(e.marital_status)} />
      </Section>

      <Section title="Contact">
        <Field label="Work email" value={e.work_email} />
        <Field label="Personal email" value={e.personal_email} />
        <Field label="Phone" value={e.phone} />
        <Field label="Alternate phone" value={e.alternate_phone} />
        <Field
          label="Address"
          value={
            [e.address_line1, e.city, e.postal_code, e.country]
              .filter(Boolean)
              .join(", ") || "—"
          }
        />
      </Section>

      <Section title="Employment">
        <Field label="Employment type" value={humanise(e.employment_type)} />
        <Field label="Status" value={humanise(e.employment_status)} />
        <Field label="Start date" value={fmtDate(e.start_date)} />
        <Field label="Confirmation date" value={fmtDate(e.confirmation_date)} />
        <Field label="Probation end" value={fmtDate(e.probation_end_date)} />
        <Field label="Contract end" value={fmtDate(e.contract_end_date)} />
        <Field label="Retirement date" value={fmtDate(e.retirement_date)} />
      </Section>

      <Section title="Organisation">
        <Field label="Department" value={e.department_name} />
        <Field label="Job title" value={e.job_title_name} />
        <Field label="Position" value={e.position_name} />
        <Field label="Grade" value={e.grade_name} />
        <Field label="Work location" value={e.work_location_name} />
        <Field label="Line manager" value={e.line_manager_name} />
      </Section>

      {showSalary && (
        <Section title="Compensation">
          <Field
            label="Current salary"
            value={
              e.current_salary
                ? `${e.salary_currency ?? ""} ${e.current_salary}`.trim()
                : "—"
            }
          />
          <Field
            label="Benefits eligible"
            value={e.benefits_eligible ? "Yes" : "No"}
          />
        </Section>
      )}

      <ContractsPanel employeeId={e.id} />
    </div>
  );
}
