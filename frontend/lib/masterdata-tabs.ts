import type { LucideIcon } from "lucide-react";
import {
  BriefcaseBusiness,
  Building2,
  CircleDot,
  Factory,
  Link2,
} from "lucide-react";

import type { AppFilterField } from "@/components/AppFilter";

export const MASTERDATA_TAB_IDS = [
  "industries",
  "companies",
  "employment-types",
  "job-sources",
  "application-statuses",
] as const;

export type MasterdataTabId = (typeof MASTERDATA_TAB_IDS)[number];

export const DEFAULT_MASTERDATA_TAB: MasterdataTabId = "industries";

export function isMasterdataTab(value: string | null | undefined): value is MasterdataTabId {
  return value != null && (MASTERDATA_TAB_IDS as readonly string[]).includes(value);
}

export type MasterdataColumnKind = "text" | "key" | "number" | "status" | "industry" | "url";

export type MasterdataColumn = {
  key: string;
  label: string;
  kind: MasterdataColumnKind;
};

export type MasterdataFormField =
  | { name: string; label: string; type: "text" | "url" | "number" }
  | { name: string; label: string; type: "switch" }
  | {
      name: string;
      label: string;
      type: "select";
      placeholder?: string;
      optionsSource?: "industries";
    };

export type MasterdataTabConfig = {
  id: MasterdataTabId;
  label: string;
  icon: LucideIcon;
  noun: string;
  searchPlaceholder: string;
  columns: MasterdataColumn[];
  filterFields: AppFilterField[];
  formFields: MasterdataFormField[];
};

const statusFilterField: AppFilterField = {
  type: "select",
  key: "status",
  label: "Status",
  placeholder: "Any status",
  options: [
    { label: "Active", value: "active" },
    { label: "Inactive", value: "inactive" },
  ],
};

const keyedColumns: MasterdataColumn[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "key", label: "Key", kind: "key" },
  { key: "sort_order", label: "Order", kind: "number" },
  { key: "is_active", label: "Status", kind: "status" },
];

const keyedFormFields: MasterdataFormField[] = [
  { name: "name", label: "Name", type: "text" },
  { name: "key", label: "Key", type: "text" },
  { name: "sort_order", label: "Sort order", type: "number" },
  { name: "is_active", label: "Active", type: "switch" },
];

export const masterdataTabConfigs: Record<MasterdataTabId, MasterdataTabConfig> = {
  industries: {
    id: "industries",
    label: "Industries",
    icon: Factory,
    noun: "industry",
    searchPlaceholder: "Search industries…",
    columns: keyedColumns,
    filterFields: [statusFilterField],
    formFields: keyedFormFields,
  },
  companies: {
    id: "companies",
    label: "Companies",
    icon: Building2,
    noun: "company",
    searchPlaceholder: "Search companies…",
    columns: [
      { key: "name", label: "Name", kind: "text" },
      { key: "industry", label: "Industry", kind: "industry" },
      { key: "website", label: "Website", kind: "url" },
    ],
    filterFields: [
      {
        type: "select",
        key: "industry_id",
        label: "Industry",
        placeholder: "Any industry",
        options: [],
      },
    ],
    formFields: [
      { name: "name", label: "Name", type: "text" },
      {
        name: "industry_id",
        label: "Industry",
        type: "select",
        placeholder: "No industry",
        optionsSource: "industries",
      },
      { name: "website", label: "Website", type: "url" },
      { name: "logo_url", label: "Logo URL", type: "url" },
    ],
  },
  "employment-types": {
    id: "employment-types",
    label: "Employment types",
    icon: BriefcaseBusiness,
    noun: "employment type",
    searchPlaceholder: "Search employment types…",
    columns: keyedColumns,
    filterFields: [statusFilterField],
    formFields: keyedFormFields,
  },
  "job-sources": {
    id: "job-sources",
    label: "Job sources",
    icon: Link2,
    noun: "job source",
    searchPlaceholder: "Search job sources…",
    columns: keyedColumns,
    filterFields: [statusFilterField],
    formFields: keyedFormFields,
  },
  "application-statuses": {
    id: "application-statuses",
    label: "Application statuses",
    icon: CircleDot,
    noun: "status",
    searchPlaceholder: "Search statuses…",
    columns: keyedColumns,
    filterFields: [statusFilterField],
    formFields: keyedFormFields,
  },
};

export function getMasterdataTabConfig(tab: MasterdataTabId): MasterdataTabConfig {
  return masterdataTabConfigs[tab];
}