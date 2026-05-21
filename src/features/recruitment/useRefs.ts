import { useQuery } from "@tanstack/react-query";
import type { SelectOption } from "@/components/ui/Select";
import { organisationService } from "@/services/organisation";
import { recruitmentService } from "@/services/recruitment";
import { employeesService } from "@/services/employees";

/** Reference-select option lists for recruitment forms. */
export interface RecruitmentRefs {
  departments: SelectOption[];
  jobTitles: SelectOption[];
  grades: SelectOption[];
  locations: SelectOption[];
  employees: SelectOption[];
  postings: SelectOption[];
  requisitions: SelectOption[];
}

/** Fetches the reference lists recruitment forms select against. */
export function useRecruitmentRefs(enabled: boolean): RecruitmentRefs {
  const departments = useQuery({
    queryKey: ["org", "departments", "options"],
    queryFn: () => organisationService.options("departments"),
    enabled,
  });
  const jobTitles = useQuery({
    queryKey: ["org", "job-titles", "options"],
    queryFn: () => organisationService.options("job-titles"),
    enabled,
  });
  const grades = useQuery({
    queryKey: ["org", "grades", "options"],
    queryFn: () => organisationService.options("grades"),
    enabled,
  });
  const locations = useQuery({
    queryKey: ["org", "locations", "options"],
    queryFn: () => organisationService.options("locations"),
    enabled,
  });
  const employees = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled,
  });
  const postings = useQuery({
    queryKey: ["recruitment", "postings", "options"],
    queryFn: () => recruitmentService.postingOptions(),
    enabled,
  });
  const requisitions = useQuery({
    queryKey: ["recruitment", "requisitions", "options"],
    queryFn: () => recruitmentService.requisitionOptions(),
    enabled,
  });

  return {
    departments: (departments.data ?? []).map((d) => ({
      value: d.id,
      label: String(d.name),
    })),
    jobTitles: (jobTitles.data ?? []).map((j) => ({
      value: j.id,
      label: String(j.name),
    })),
    grades: (grades.data ?? []).map((g) => ({
      value: g.id,
      label: String(g.name),
    })),
    locations: (locations.data ?? []).map((l) => ({
      value: l.id,
      label: String(l.name),
    })),
    employees: (employees.data?.results ?? []).map((e) => ({
      value: e.id,
      label: `${e.full_name} (${e.employee_number})`,
    })),
    postings: (postings.data ?? []).map((p) => ({
      value: p.id,
      label: p.title,
    })),
    requisitions: (requisitions.data ?? []).map((r) => ({
      value: r.id,
      label: `${r.reference} — ${r.title}`,
    })),
  };
}
