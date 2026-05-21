import { useQuery } from "@tanstack/react-query";
import type { SelectOption } from "@/components/ui/Select";
import { employeesService } from "@/services/employees";
import { performanceService } from "@/services/performance";

/** Employee and review-cycle option lists for performance forms. */
export function usePerformanceRefs(enabled: boolean): {
  employees: SelectOption[];
  cycles: SelectOption[];
} {
  const employees = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled,
  });
  const cycles = useQuery({
    queryKey: ["performance", "cycle-options"],
    queryFn: () => performanceService.cycleOptions(),
    enabled,
  });

  return {
    employees: (employees.data?.results ?? []).map((e) => ({
      value: e.id,
      label: `${e.full_name} (${e.employee_number})`,
    })),
    cycles: (cycles.data ?? []).map((c) => ({ value: c.id, label: c.name })),
  };
}
