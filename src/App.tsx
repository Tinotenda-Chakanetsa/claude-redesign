import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { NAV_GROUPS } from "@/routes/navigation";
import { PageLoader } from "@/components/ui/Spinner";

// Code-split every route for fast initial loads.
const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const DashboardPage = lazy(() => import("@/features/dashboard/DashboardPage"));
const PeopleListPage = lazy(() => import("@/features/people/PeopleListPage"));
const EmployeeDetailPage = lazy(
  () => import("@/features/people/EmployeeDetailPage"),
);
const LeaveListPage = lazy(() => import("@/features/leave/LeaveListPage"));
const LeaveRequestDetailPage = lazy(
  () => import("@/features/leave/LeaveRequestDetailPage"),
);
const DocumentsListPage = lazy(
  () => import("@/features/documents/DocumentsListPage"),
);
const DocumentDetailPage = lazy(
  () => import("@/features/documents/DocumentDetailPage"),
);
const OrganisationPage = lazy(
  () => import("@/features/organisation/OrganisationPage"),
);
const RecruitmentPage = lazy(
  () => import("@/features/recruitment/RecruitmentPage"),
);
const CandidateDetailPage = lazy(
  () => import("@/features/recruitment/CandidateDetailPage"),
);
const OnboardingPage = lazy(
  () => import("@/features/onboarding/OnboardingPage"),
);
const ProgrammeDetailPage = lazy(
  () => import("@/features/onboarding/ProgrammeDetailPage"),
);
const PayrollPage = lazy(() => import("@/features/payroll/PayrollPage"));
const PeriodDetailPage = lazy(
  () => import("@/features/payroll/PeriodDetailPage"),
);
const BenefitsPage = lazy(() => import("@/features/benefits/BenefitsPage"));
const PerformancePage = lazy(
  () => import("@/features/performance/PerformancePage"),
);
const ReviewDetailPage = lazy(
  () => import("@/features/performance/ReviewDetailPage"),
);
const LearningPage = lazy(() => import("@/features/learning/LearningPage"));
const AssetsPage = lazy(() => import("@/features/assets/AssetsPage"));
const AttendancePage = lazy(
  () => import("@/features/attendance/AttendancePage"),
);
const ImportsPage = lazy(() => import("@/features/imports/ImportsPage"));
const PoliciesPage = lazy(() => import("@/features/policies/PoliciesPage"));
const HRCasesPage = lazy(() => import("@/features/hr-cases/HRCasesPage"));
const CaseDetailPage = lazy(() => import("@/features/hr-cases/CaseDetailPage"));
const ReportsPage = lazy(() => import("@/features/reports/ReportsPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));
const AuditLogsPage = lazy(() => import("@/features/audit/AuditLogsPage"));
const ComingSoonPage = lazy(() => import("@/features/misc/ComingSoonPage"));
const NotFoundPage = lazy(() => import("@/features/misc/NotFoundPage"));

// Modules whose screens are deferred render the polished placeholder.
const comingSoonPaths = NAV_GROUPS.flatMap((g) => g.items)
  .filter((i) => i.comingSoon)
  .map((i) => i.path);

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="/people" element={<PeopleListPage />} />
              <Route path="/people/:id" element={<EmployeeDetailPage />} />
              <Route path="/leave" element={<LeaveListPage />} />
              <Route path="/leave/:id" element={<LeaveRequestDetailPage />} />
              <Route path="/documents" element={<DocumentsListPage />} />
              <Route path="/documents/:id" element={<DocumentDetailPage />} />
              <Route path="/organisation" element={<OrganisationPage />} />
              <Route path="/recruitment" element={<RecruitmentPage />} />
              <Route
                path="/recruitment/candidates/:id"
                element={<CandidateDetailPage />}
              />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/onboarding/:id" element={<ProgrammeDetailPage />} />
              <Route path="/payroll" element={<PayrollPage />} />
              <Route
                path="/payroll/periods/:id"
                element={<PeriodDetailPage />}
              />
              <Route path="/benefits" element={<BenefitsPage />} />
              <Route path="/performance" element={<PerformancePage />} />
              <Route
                path="/performance/reviews/:id"
                element={<ReviewDetailPage />}
              />
              <Route path="/learning" element={<LearningPage />} />
              <Route path="/assets" element={<AssetsPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/imports" element={<ImportsPage />} />
              <Route path="/policies" element={<PoliciesPage />} />
              <Route path="/hr-cases" element={<HRCasesPage />} />
              <Route path="/hr-cases/:id" element={<CaseDetailPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/audit-logs" element={<AuditLogsPage />} />
              {comingSoonPaths.map((path) => (
                <Route key={path} path={path} element={<ComingSoonPage />} />
              ))}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
