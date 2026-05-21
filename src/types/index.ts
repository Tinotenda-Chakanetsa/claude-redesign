/** Shared API/domain types. */

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string;
  avatar: string | null;
  is_active: boolean;
  is_platform_admin: boolean;
  is_email_verified: boolean;
  mfa_enabled: boolean;
  created_at: string;
}

export interface Membership {
  id: string;
  tenant_id: string;
  tenant_name: string;
  tenant_slug: string;
  is_owner: boolean;
  is_default: boolean;
  role_names: string[];
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
  active_tenant_id: string | null;
  memberships: Membership[];
}

export interface MeResponse {
  user: User;
  memberships: Membership[];
  active_tenant_id: string | null;
  permissions: string[];
}

/** Standard paginated list envelope from the backend. */
export interface Paginated<T> {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiError {
  error: {
    type: string;
    detail: unknown;
    request_id: string;
  };
}

/** A row in the employee directory (EmployeeListSerializer). */
export interface EmployeeListItem {
  id: string;
  employee_number: string;
  full_name: string;
  preferred_name: string;
  work_email: string;
  photo: string | null;
  department: string | null;
  department_name: string | null;
  job_title: string | null;
  job_title_name: string | null;
  line_manager: string | null;
  line_manager_name: string | null;
  employment_type: string;
  employment_status: string;
  start_date: string | null;
}

/** A full employee record (EmployeeSerializer). Sensitive fields are
 *  present only when the caller holds `employees.view_salary`. */
export interface EmployeeDetail extends EmployeeListItem {
  first_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string | null;
  marital_status: string;
  national_id: string;
  passport_number: string;
  personal_email: string;
  phone: string;
  alternate_phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  position_name: string | null;
  grade_name: string | null;
  work_location_name: string | null;
  confirmation_date: string | null;
  probation_end_date: string | null;
  contract_start_date: string | null;
  contract_end_date: string | null;
  retirement_date: string | null;
  end_date: string | null;
  exit_reason: string;
  benefits_eligible: boolean;
  notes: string;
  current_salary?: string | null;
  salary_currency?: string;
  created_at: string;
  updated_at: string;
}

/** Role-based dashboard payload from `/reports/dashboard/`. */
export interface DashboardResponse {
  audience: string;
  metrics: Record<string, unknown>;
}

/* --- Audit log (spec §5) ------------------------------------------------ */

/** An immutable audit-trail entry (AuditLogSerializer). */
export interface AuditLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  description: string;
  actor: string | null;
  actor_email: string | null;
  changes: Record<string, unknown> | null;
  reason: string;
  request_id: string;
  ip_address: string | null;
  created_at: string;
}

/* --- System settings (spec §15) ----------------------------------------- */

/** A typed per-tenant configuration value (SystemSettingSerializer). */
export interface SystemSetting {
  id: string;
  key: string;
  group: string;
  label: string;
  description: string;
  value_type: string;
  value_type_display: string;
  value: string;
  typed_value: unknown;
  is_public: boolean;
  is_editable: boolean;
  created_at: string;
  updated_at: string;
}

/* --- Reports & analytics (spec §9.17) ----------------------------------- */

/** An entry in the report catalogue. */
export interface ReportCatalogueItem {
  key: string;
  label: string;
  description: string;
}

/** A column definition within a report result. */
export interface ReportColumn {
  key: string;
  label: string;
}

/** The payload from `/reports/run/`. */
export interface ReportRunResult {
  report: string;
  generated_at: string;
  columns: ReportColumn[];
  rows: Record<string, unknown>[];
  summary: Record<string, unknown>;
  row_count: number;
}

/** A saved report configuration (SavedReportSerializer). */
export interface SavedReport {
  id: string;
  name: string;
  report_key: string;
  report_key_display: string;
  description: string;
  filters: Record<string, unknown>;
  owner: string | null;
  owner_name: string | null;
  is_shared: boolean;
  created_at: string;
  updated_at: string;
}

/* --- HR helpdesk / case management (spec §9.22) ------------------------- */

export interface CaseCategory {
  id: string;
  name: string;
  code: string;
  description: string;
  default_sla_hours: number;
  is_active: boolean;
  case_count: number;
  created_at: string;
  updated_at: string;
}

export interface CaseComment {
  id: string;
  case: string;
  author: string | null;
  author_name: string | null;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export interface CaseAttachment {
  id: string;
  case: string;
  file: string | null;
  description: string;
  uploaded_by: string | null;
  created_at: string;
}

/** A full HR case with comments and attachments (HRCaseSerializer). */
export interface HRCase {
  id: string;
  reference: string;
  subject: string;
  description: string;
  category: string | null;
  category_name: string | null;
  raised_by: string;
  raised_by_name: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  priority: string;
  priority_display: string;
  status: string;
  status_display: string;
  sla_due_at: string | null;
  resolved_at: string | null;
  resolution_notes: string;
  closed_at: string | null;
  comments: CaseComment[];
  attachments: CaseAttachment[];
  created_at: string;
  updated_at: string;
}

/** A lightweight HR case row (HRCaseListSerializer). */
export interface HRCaseListItem {
  id: string;
  reference: string;
  subject: string;
  category: string | null;
  category_name: string | null;
  raised_by: string;
  raised_by_name: string;
  priority: string;
  status: string;
  status_display: string;
  sla_due_at: string | null;
  created_at: string;
}

/* --- Asset management (spec §9.23) -------------------------------------- */

export interface AssetCategory {
  id: string;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
  asset_count: number;
  created_at: string;
  updated_at: string;
}

export interface Asset {
  id: string;
  category: string | null;
  category_name: string | null;
  name: string;
  asset_tag: string;
  serial_number: string;
  description: string;
  status: string;
  status_display: string;
  condition: string;
  condition_display: string;
  purchase_date: string | null;
  purchase_cost: string | null;
  currency: string;
  location: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface AssetAssignment {
  id: string;
  asset: string;
  asset_name: string;
  asset_tag: string;
  employee: string;
  employee_name: string;
  status: string;
  status_display: string;
  issued_date: string | null;
  issued_by: string | null;
  issue_condition: string;
  due_return_date: string | null;
  returned_date: string | null;
  return_condition: string;
  returned_to: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

/* --- Leave & absence (spec §9.8) ---------------------------------------- */

/** A configurable leave category and its rules (LeaveTypeSerializer). */
export interface LeaveType {
  id: string;
  name: string;
  code: string;
  category: string;
  category_display: string;
  description: string;
  colour: string;
  is_paid: boolean;
  default_annual_days: string;
  accrual_method: string;
  allow_carry_forward: boolean;
  max_carry_forward_days: string;
  requires_approval: boolean;
  requires_hr_confirmation: boolean;
  extra_approval_stage: boolean;
  extra_approval_label: string;
  notify_finance: boolean;
  requires_documentation: boolean;
  min_notice_days: number;
  max_consecutive_days: number;
  allow_negative_balance: boolean;
  gender_eligibility: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** An employee's balance for one leave type in one year (LeaveBalanceSerializer). */
export interface LeaveBalance {
  id: string;
  employee: string;
  employee_name: string;
  leave_type: string;
  leave_type_name: string;
  leave_type_code: string;
  year: number;
  entitled_days: string;
  carried_forward_days: string;
  taken_days: string;
  pending_days: string;
  adjustment_days: string;
  adjustment_reason: string;
  entitlement_total: string;
  available_days: string;
  created_at: string;
  updated_at: string;
}

/** One stage of a request's approval chain (LeaveApprovalSerializer). */
export interface LeaveApproval {
  id: string;
  stage: string;
  stage_display: string;
  sequence: number;
  label: string;
  status: string;
  status_display: string;
  decided_by: string | null;
  decided_by_name: string | null;
  decided_at: string | null;
  comments: string;
}

/** A lightweight leave-request row (LeaveRequestListSerializer). */
export interface LeaveRequestListItem {
  id: string;
  employee: string;
  employee_name: string;
  leave_type: string;
  leave_type_name: string;
  leave_type_colour: string;
  start_date: string;
  end_date: string;
  total_days: string;
  status: string;
  status_display: string;
  current_stage: string | null;
}

/** A full leave request with its approval chain (LeaveRequestSerializer). */
export interface LeaveRequest extends LeaveRequestListItem {
  leave_type_code: string;
  start_portion: string;
  end_portion: string;
  reason: string;
  contact_during_leave: string;
  supporting_document: string | null;
  current_stage_display: string | null;
  submitted_at: string | null;
  decided_at: string | null;
  decision_note: string;
  approvals: LeaveApproval[];
  is_editable: boolean;
  created_at: string;
  updated_at: string;
}

/* --- Document management (spec §9.13) ----------------------------------- */

/** A configurable document category (DocumentCategorySerializer). */
export interface DocumentCategory {
  id: string;
  name: string;
  code: string;
  description: string;
  is_required: boolean;
  requires_approval: boolean;
  is_sensitive: boolean;
  tracks_expiry: boolean;
  allowed_extensions: string[];
  max_file_size_mb: number | null;
  is_active: boolean;
  document_count: number;
  created_at: string;
  updated_at: string;
}

/** One uploaded revision of a document (DocumentVersionSerializer). */
export interface DocumentVersion {
  id: string;
  version_number: number;
  file_url: string | null;
  original_filename: string;
  file_size: number;
  content_type: string;
  is_current: boolean;
  notes: string;
  uploaded_by_name: string | null;
  created_at: string;
}

/** A lightweight document row (DocumentListSerializer). */
export interface DocumentListItem {
  id: string;
  employee: string;
  employee_name: string;
  category: string;
  category_name: string;
  title: string;
  status: string;
  status_display: string;
  is_confidential: boolean;
  expiry_date: string | null;
  version_count: number;
  created_at: string;
}

/** A full document record with version history (DocumentSerializer). */
export interface Document {
  id: string;
  employee: string;
  employee_name: string;
  category: string;
  category_name: string;
  category_code: string;
  title: string;
  description: string;
  status: string;
  status_display: string;
  is_confidential: boolean;
  issue_date: string | null;
  expiry_date: string | null;
  current_version: DocumentVersion | null;
  versions: DocumentVersion[];
  version_count: number;
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  review_note: string;
  created_at: string;
  updated_at: string;
}

/** Response from `/documents/:id/download/`. */
export interface DocumentDownload {
  document: string;
  version: number;
  filename: string;
  content_type: string;
  url: string;
}

/* --- Organisation structure (spec §9.2) --------------------------------- */

export interface CostCentre {
  id: string;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface Location {
  id: string;
  name: string;
  code: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  timezone: string;
  is_active: boolean;
  created_at: string;
}

export interface Grade {
  id: string;
  name: string;
  code: string;
  level: number;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  parent: string | null;
  parent_name: string | null;
  cost_centre: string | null;
  cost_centre_name: string | null;
  location: string | null;
  location_name: string | null;
  head: string | null;
  head_name: string | null;
  is_active: boolean;
  employee_count: number;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  code: string;
  department: string;
  department_name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface JobTitle {
  id: string;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface Position {
  id: string;
  name: string;
  job_title: string;
  job_title_name: string;
  department: string;
  department_name: string;
  grade: string | null;
  grade_name: string | null;
  location: string | null;
  location_name: string | null;
  reports_to: string | null;
  headcount: number;
  is_vacant: boolean;
  is_active: boolean;
  created_at: string;
}

/** A node in the department org-chart tree (`/organisation/departments/chart/`). */
export interface OrgChartNode {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
  children: OrgChartNode[];
}

/* --- Recruitment / ATS (spec §9.5) -------------------------------------- */

export interface JobRequisition {
  id: string;
  reference: string;
  title: string;
  department: string | null;
  department_name: string | null;
  job_title: string | null;
  grade: string | null;
  headcount: number;
  employment_type: string;
  hiring_manager: string | null;
  status: string;
  status_display: string;
  reason: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobPosting {
  id: string;
  requisition: string | null;
  title: string;
  description: string;
  location: string | null;
  location_name: string | null;
  employment_type: string;
  is_internal: boolean;
  status: string;
  status_display: string;
  posted_date: string | null;
  closing_date: string | null;
  candidate_count: number;
  created_at: string;
  updated_at: string;
}

export interface CandidateDocument {
  id: string;
  candidate: string;
  doc_type: string;
  file: string | null;
  description: string;
  created_at: string;
}

export interface Interview {
  id: string;
  candidate: string;
  candidate_name: string;
  scheduled_at: string | null;
  mode: string;
  location: string;
  interviewers: string[];
  status: string;
  status_display: string;
  score: number | null;
  feedback: string;
  created_at: string;
  updated_at: string;
}

export interface Offer {
  id: string;
  candidate: string;
  candidate_name: string;
  job_title: string;
  salary: string | null;
  currency: string;
  employment_type: string;
  start_date: string | null;
  expiry_date: string | null;
  status: string;
  status_display: string;
  notes: string;
  approved_by: string | null;
  approved_at: string | null;
  sent_at: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

/** A lightweight candidate row (CandidateListSerializer). */
export interface CandidateListItem {
  id: string;
  posting: string | null;
  posting_title: string | null;
  full_name: string;
  email: string;
  stage: string;
  stage_display: string;
  rating: number | null;
  applied_at: string | null;
  created_at: string;
}

/* --- Learning & development (spec §9.19) -------------------------------- */

export interface TrainingCourse {
  id: string;
  name: string;
  code: string;
  category: string;
  category_display: string;
  description: string;
  delivery_mode: string;
  delivery_mode_display: string;
  provider: string;
  duration_hours: string;
  is_compliance: boolean;
  provides_certification: boolean;
  certification_validity_months: number | null;
  pass_score: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** A full training record (TrainingRecordSerializer). */
export interface TrainingRecord {
  id: string;
  employee: string;
  employee_name: string;
  course: string;
  course_name: string;
  course_code: string;
  status: string;
  status_display: string;
  assigned_by: string | null;
  assigned_date: string | null;
  due_date: string | null;
  started_at: string | null;
  completed_date: string | null;
  score: number | null;
  passed: boolean;
  certificate_number: string;
  certificate_expiry_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

/** A lightweight training-record row (TrainingRecordListSerializer). */
export interface TrainingRecordListItem {
  id: string;
  employee: string;
  employee_name: string;
  course: string;
  course_name: string;
  status: string;
  status_display: string;
  due_date: string | null;
  completed_date: string | null;
  certificate_expiry_date: string | null;
  created_at: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmployeeSkill {
  id: string;
  employee: string;
  employee_name: string;
  skill: string;
  skill_name: string;
  proficiency: string;
  proficiency_display: string;
  training_record: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

/* --- Performance management (spec §9.18) -------------------------------- */

export interface ReviewCycle {
  id: string;
  name: string;
  description: string;
  period_start: string | null;
  period_end: string | null;
  status: string;
  status_display: string;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  employee: string;
  employee_name: string;
  cycle: string | null;
  title: string;
  description: string;
  category: string;
  category_display: string;
  weight: string;
  target: string;
  progress: number;
  status: string;
  status_display: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewItem {
  id: string;
  review: string;
  competency: string;
  rating: number | null;
  comment: string;
  sequence: number;
  created_at: string;
}

/** A full performance review with its competency items. */
export interface PerformanceReview {
  id: string;
  cycle: string;
  cycle_name: string;
  employee: string;
  employee_name: string;
  review_type: string;
  review_type_display: string;
  reviewer: string | null;
  reviewer_name: string | null;
  status: string;
  status_display: string;
  overall_rating: string | null;
  summary: string;
  strengths: string;
  areas_for_improvement: string;
  submitted_at: string | null;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  items: ReviewItem[];
  created_at: string;
  updated_at: string;
}

/** A lightweight review row (PerformanceReviewListSerializer). */
export interface PerformanceReviewListItem {
  id: string;
  cycle: string;
  cycle_name: string;
  employee: string;
  employee_name: string;
  review_type: string;
  status: string;
  status_display: string;
  overall_rating: string | null;
  created_at: string;
}

export interface DevelopmentPlan {
  id: string;
  employee: string;
  employee_name: string;
  cycle: string | null;
  title: string;
  description: string;
  actions: string;
  target_date: string | null;
  status: string;
  status_display: string;
  created_at: string;
  updated_at: string;
}

/* --- Benefits administration (spec §9.11) ------------------------------- */

export interface BenefitType {
  id: string;
  name: string;
  code: string;
  category: string;
  category_display: string;
  description: string;
  provider: string;
  contribution_basis: string;
  employee_contribution: string;
  employer_contribution: string;
  is_taxable: boolean;
  requires_approval: boolean;
  covers_dependants: boolean;
  eligibility_min_months: number;
  eligible_employment_statuses: string[];
  pay_component: string | null;
  is_active: boolean;
  enrolment_count: number;
  created_at: string;
  updated_at: string;
}

export interface BenefitEnrolmentHistory {
  id: string;
  event: string;
  event_display: string;
  note: string;
  actor: string | null;
  actor_name: string | null;
  created_at: string;
}

/** A full benefit enrolment with its history (EmployeeBenefitSerializer). */
export interface EmployeeBenefit {
  id: string;
  employee: string;
  employee_name: string;
  benefit_type: string;
  benefit_type_name: string;
  status: string;
  status_display: string;
  start_date: string | null;
  end_date: string | null;
  employee_contribution: string;
  employer_contribution: string;
  covered_dependants: string[];
  notes: string;
  approved_by: string | null;
  approved_at: string | null;
  history: BenefitEnrolmentHistory[];
  created_at: string;
  updated_at: string;
}

/** A lightweight enrolment row (EmployeeBenefitListSerializer). */
export interface EmployeeBenefitListItem {
  id: string;
  employee: string;
  employee_name: string;
  benefit_type: string;
  benefit_type_name: string;
  status: string;
  status_display: string;
  start_date: string | null;
  employee_contribution: string;
  employer_contribution: string;
}

/* --- Payroll (spec §9.10) ----------------------------------------------- */

export interface PayrollPeriod {
  id: string;
  name: string;
  code: string;
  start_date: string | null;
  end_date: string | null;
  pay_date: string | null;
  status: string;
  status_display: string;
  notes: string;
  approved_by: string | null;
  approved_at: string | null;
  record_count: number;
  created_at: string;
  updated_at: string;
}

export interface PayComponent {
  id: string;
  name: string;
  code: string;
  component_type: string;
  component_type_display: string;
  is_taxable: boolean;
  default_amount: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PayrollLine {
  id: string;
  record: string;
  component: string | null;
  line_type: string;
  description: string;
  amount: string;
  is_taxable: boolean;
  created_at: string;
}

/** A full payroll record with its allowance / deduction lines. */
export interface PayrollRecord {
  id: string;
  period: string;
  period_name: string;
  employee: string;
  employee_name: string;
  currency: string;
  basic_salary: string;
  total_allowances: string;
  total_deductions: string;
  overtime_amount: string;
  leave_without_pay_days: string;
  leave_without_pay_amount: string;
  gross_pay: string;
  net_pay: string;
  status: string;
  status_display: string;
  notes: string;
  lines: PayrollLine[];
  created_at: string;
  updated_at: string;
}

/** A lightweight payroll record row (PayrollRecordListSerializer). */
export interface PayrollRecordListItem {
  id: string;
  period: string;
  employee: string;
  employee_name: string;
  currency: string;
  basic_salary: string;
  gross_pay: string;
  net_pay: string;
  status: string;
  status_display: string;
}

/** An employee-visible payslip. */
export interface Payslip {
  id: string;
  record: string;
  employee: string;
  employee_name: string;
  period: string;
  period_name: string;
  reference: string;
  is_published: boolean;
  published_at: string | null;
  snapshot: Record<string, unknown>;
  created_at: string;
}

/* --- Onboarding / offboarding (spec §9.6, §9.7) ------------------------- */

export interface ChecklistTaskTemplate {
  id: string;
  template: string;
  title: string;
  description: string;
  owner_role: string;
  owner_role_display: string;
  sequence: number;
  due_offset_days: number;
  created_at: string;
}

export interface ChecklistTemplate {
  id: string;
  name: string;
  programme_type: string;
  programme_type_display: string;
  description: string;
  is_default: boolean;
  is_active: boolean;
  task_templates: ChecklistTaskTemplate[];
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface OnboardingTask {
  id: string;
  programme: string;
  title: string;
  description: string;
  owner_role: string;
  owner_role_display: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  sequence: number;
  status: string;
  status_display: string;
  due_date: string | null;
  completed_at: string | null;
  completed_by: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

/** A lightweight programme row (OnboardingProgrammeListSerializer). */
export interface OnboardingProgrammeListItem {
  id: string;
  employee: string;
  employee_name: string;
  programme_type: string;
  status: string;
  status_display: string;
  start_date: string | null;
  target_completion_date: string | null;
  created_at: string;
}

/** A full programme record with its tasks (OnboardingProgrammeSerializer). */
export interface OnboardingProgramme {
  id: string;
  employee: string;
  employee_name: string;
  programme_type: string;
  programme_type_display: string;
  template: string | null;
  template_name: string | null;
  status: string;
  status_display: string;
  start_date: string | null;
  target_completion_date: string | null;
  completed_at: string | null;
  notes: string;
  tasks: OnboardingTask[];
  created_at: string;
  updated_at: string;
}

/** Onboarding dashboard payload (`/onboarding/dashboard/`). */
export interface OnboardingDashboard {
  active_onboarding: number;
  active_offboarding: number;
  completed_programmes: number;
  open_tasks: number;
  overdue_tasks: number;
}

/** A full candidate record (CandidateSerializer). */
export interface Candidate {
  id: string;
  posting: string | null;
  posting_title: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  source: string;
  stage: string;
  stage_display: string;
  rating: number | null;
  summary: string;
  notes: string;
  rejection_reason: string;
  applied_at: string | null;
  linked_employee: string | null;
  documents: CandidateDocument[];
  interviews: Interview[];
  offer: Offer | null;
  created_at: string;
  updated_at: string;
}

/* --- Time & attendance (spec §9.9) -------------------------------------- */

export interface Shift {
  id: string;
  name: string;
  code: string;
  description: string;
  start_time: string;
  end_time: string;
  break_minutes: number;
  grace_in_minutes: number;
  grace_out_minutes: number;
  is_active: boolean;
  scheduled_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecord {
  id: string;
  employee: string;
  employee_name: string;
  timesheet: string | null;
  shift: string | null;
  shift_name: string | null;
  work_date: string;
  entry_type: string;
  entry_type_display: string;
  status: string;
  status_display: string;
  clock_in: string | null;
  clock_out: string | null;
  break_minutes: number;
  worked_minutes: number;
  overtime_minutes: number;
  is_late: boolean;
  late_minutes: number;
  is_early_departure: boolean;
  early_departure_minutes: number;
  approval_status: string;
  approval_status_display: string;
  is_exception: boolean;
  decided_by: string | null;
  decided_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface TimesheetTotals {
  days: number;
  worked_minutes: number;
  overtime_minutes: number;
  late_days: number;
  absent_days: number;
}

export interface Timesheet {
  id: string;
  employee: string;
  employee_name: string;
  period_start: string;
  period_end: string;
  status: string;
  status_display: string;
  submitted_at: string | null;
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string;
  exported_at: string | null;
  notes: string;
  totals: TimesheetTotals;
  created_at: string;
  updated_at: string;
}

export interface AttendanceToday {
  record: AttendanceRecord | null;
  shifts: Shift[];
}

/* --- Employment contracts (spec §9.1) ----------------------------------- */

export interface EmploymentContract {
  id: string;
  employee: string;
  reference: string;
  contract_type: string;
  status: string;
  job_title: string;
  start_date: string;
  end_date: string | null;
  signed_date: string | null;
  document: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ContractTemplate {
  id: string;
  name: string;
  code: string;
  description: string;
  template_file: string;
  /** Every {{ token }} the uploaded .docx contains. */
  discovered_placeholders: string[];
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContractTemplateTokens {
  /** Tokens the system can fill from tenant/employee/contract data. */
  auto: string[];
  /** Tokens only HR knows — must be supplied at generation time. */
  manual: string[];
  /** Every token the template references. */
  all: string[];
}

/* --- Policies & Acknowledgements (spec §9.24) --------------------------- */

export interface PolicyVersion {
  id: string;
  policy: string;
  version: string;
  document: string | null;
  effective_date: string | null;
  change_summary: string;
  published_at: string | null;
  published_by: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Policy {
  id: string;
  title: string;
  code: string;
  category: string;
  category_display: string;
  description: string;
  owner: string | null;
  owner_name: string;
  requires_acknowledgement: boolean;
  is_active: boolean;
  current_version: string | null;
  current_version_detail: PolicyVersion | null;
  assignment_count: number;
  pending_count: number;
  created_at: string;
  updated_at: string;
}

export interface PolicyAssignment {
  id: string;
  policy: string;
  policy_title: string;
  policy_code: string;
  policy_category: string;
  employee: string;
  employee_name: string;
  due_date: string | null;
  acknowledged_at: string | null;
  acknowledged_version: string | null;
  current_version: string;
  is_acknowledged: boolean;
  comment: string;
  assigned_by: string | null;
  created_at: string;
  updated_at: string;
}

/* --- Data import (spec §9.14) ------------------------------------------- */

export interface ImportError {
  id: string;
  row_number: number;
  field: string;
  error: string;
}

export interface ImportBatchListItem {
  id: string;
  entity_type: string;
  entity_type_display: string;
  status: string;
  status_display: string;
  original_filename: string;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  committed_rows: number;
  committed_at: string | null;
  created_at: string;
}

export interface ImportBatch extends ImportBatchListItem {
  notes: string;
  errors: ImportError[];
}
