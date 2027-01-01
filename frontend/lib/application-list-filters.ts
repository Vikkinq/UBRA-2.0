import type { AppFilterField } from "@/components/AppFilter";
import type { CompanyOption, FilterOption } from "@/lib/types/job-applications";

export const emptyApplicationListFilters: Record<string, string> = {
  statusId: "",
  employmentTypeId: "",
  sourceId: "",
  companyId: "",
  appliedFrom: "",
  appliedTo: "",
};

export function buildApplicationFilterFields(
  statusOptions: FilterOption[],
  employmentTypeOptions: FilterOption[],
  sourceOptions: FilterOption[],
  companyOptions: CompanyOption[],
): AppFilterField[] {
  const toSelectOptions = (options: FilterOption[]) =>
    options.map((option) => ({
      label: option.label ?? "Untitled",
      value: String(option.value),
    }));

  return [
    {
      type: "select",
      key: "statusId",
      label: "Status",
      options: toSelectOptions(statusOptions),
    },
    {
      type: "select",
      key: "employmentTypeId",
      label: "Employment type",
      options: toSelectOptions(employmentTypeOptions),
    },
    {
      type: "select",
      key: "sourceId",
      label: "Source",
      options: toSelectOptions(sourceOptions),
    },
    {
      type: "select",
      key: "companyId",
      label: "Company",
      options: companyOptions.map((company) => ({
        label: company.name,
        value: String(company.id),
      })),
    },
    {
      type: "dateRange",
      label: "Applied date",
      fromKey: "appliedFrom",
      toKey: "appliedTo",
    },
  ];
}

export function applicationFiltersToSearchParams(filters: Record<string, string>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value.trim() !== "") params.set(key, value.trim());
  }
  return params;
}