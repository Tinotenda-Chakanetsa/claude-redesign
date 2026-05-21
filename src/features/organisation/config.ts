import type { OrgEntity } from "@/services/organisation";

export type FieldType = "text" | "textarea" | "number" | "checkbox" | "ref";

/** A reference target for a select field. */
export type RefTarget = OrgEntity | "employees";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** For `type: "ref"` — the collection supplying the options. */
  ref?: RefTarget;
}

export interface ColumnDef {
  /** Record key to read (use `*_name` keys for FK display values). */
  key: string;
  header: string;
}

export interface EntityConfig {
  entity: OrgEntity;
  /** Plural label — used for the tab and headings. */
  label: string;
  /** Singular label — used in buttons and the form modal. */
  singular: string;
  columns: ColumnDef[];
  fields: FieldDef[];
}

const ACTIVE: FieldDef = { name: "is_active", label: "Active", type: "checkbox" };
const ACTIVE_COL: ColumnDef = { key: "is_active", header: "Status" };

/** Definitions for every structural entity, driving the generic panels. */
export const ORG_ENTITIES: EntityConfig[] = [
  {
    entity: "departments",
    label: "Departments",
    singular: "Department",
    columns: [
      { key: "name", header: "Name" },
      { key: "code", header: "Code" },
      { key: "parent_name", header: "Parent" },
      { key: "head_name", header: "Head" },
      { key: "employee_count", header: "Employees" },
      ACTIVE_COL,
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "code", label: "Code", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "parent", label: "Parent department", type: "ref", ref: "departments" },
      { name: "cost_centre", label: "Cost centre", type: "ref", ref: "cost-centres" },
      { name: "location", label: "Location", type: "ref", ref: "locations" },
      { name: "head", label: "Department head", type: "ref", ref: "employees" },
      ACTIVE,
    ],
  },
  {
    entity: "teams",
    label: "Teams",
    singular: "Team",
    columns: [
      { key: "name", header: "Name" },
      { key: "code", header: "Code" },
      { key: "department_name", header: "Department" },
      ACTIVE_COL,
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "code", label: "Code", type: "text", required: true },
      {
        name: "department",
        label: "Department",
        type: "ref",
        ref: "departments",
        required: true,
      },
      { name: "description", label: "Description", type: "textarea" },
      ACTIVE,
    ],
  },
  {
    entity: "positions",
    label: "Positions",
    singular: "Position",
    columns: [
      { key: "name", header: "Name" },
      { key: "job_title_name", header: "Job title" },
      { key: "department_name", header: "Department" },
      { key: "grade_name", header: "Grade" },
      { key: "headcount", header: "Headcount" },
      { key: "is_vacant", header: "Vacant" },
      ACTIVE_COL,
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      {
        name: "job_title",
        label: "Job title",
        type: "ref",
        ref: "job-titles",
        required: true,
      },
      {
        name: "department",
        label: "Department",
        type: "ref",
        ref: "departments",
        required: true,
      },
      { name: "grade", label: "Grade", type: "ref", ref: "grades" },
      { name: "location", label: "Location", type: "ref", ref: "locations" },
      { name: "reports_to", label: "Reports to", type: "ref", ref: "positions" },
      { name: "headcount", label: "Headcount", type: "number" },
      { name: "is_vacant", label: "Vacant", type: "checkbox" },
      ACTIVE,
    ],
  },
  {
    entity: "job-titles",
    label: "Job titles",
    singular: "Job title",
    columns: [
      { key: "name", header: "Name" },
      { key: "code", header: "Code" },
      ACTIVE_COL,
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "code", label: "Code", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      ACTIVE,
    ],
  },
  {
    entity: "grades",
    label: "Grades",
    singular: "Grade",
    columns: [
      { key: "name", header: "Name" },
      { key: "code", header: "Code" },
      { key: "level", header: "Level" },
      ACTIVE_COL,
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "code", label: "Code", type: "text", required: true },
      { name: "level", label: "Level", type: "number" },
      { name: "description", label: "Description", type: "textarea" },
      ACTIVE,
    ],
  },
  {
    entity: "locations",
    label: "Locations",
    singular: "Location",
    columns: [
      { key: "name", header: "Name" },
      { key: "code", header: "Code" },
      { key: "city", header: "City" },
      { key: "country", header: "Country" },
      ACTIVE_COL,
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "code", label: "Code", type: "text", required: true },
      { name: "address_line1", label: "Address line 1", type: "text" },
      { name: "address_line2", label: "Address line 2", type: "text" },
      { name: "city", label: "City", type: "text" },
      { name: "state", label: "State / region", type: "text" },
      { name: "postal_code", label: "Postal code", type: "text" },
      { name: "country", label: "Country", type: "text" },
      { name: "timezone", label: "Timezone", type: "text" },
      ACTIVE,
    ],
  },
  {
    entity: "cost-centres",
    label: "Cost centres",
    singular: "Cost centre",
    columns: [
      { key: "name", header: "Name" },
      { key: "code", header: "Code" },
      ACTIVE_COL,
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "code", label: "Code", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      ACTIVE,
    ],
  },
];
