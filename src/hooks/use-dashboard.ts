import { useQuery } from "@tanstack/react-query"
import * as dashboardService from "../services/dashboard.service"
import * as orgService from "../services/organization.service"

export function useDashboardSummary(
  year: string = String(new Date().getFullYear()),
  scope: string = "Corporate",
  month?: string,
  spYear?: string,
  includeAttendance: boolean = true
) {
  const normScope = scope === "hq" ? "HQ" : scope === "store" ? "Store" : "Corporate"
  return useQuery({
    queryKey: ["dashboardSummary", year, normScope, month, spYear, includeAttendance],
    queryFn: () =>
      dashboardService.getDashboardSummary(year, normScope, month, spYear, includeAttendance),
  })
}

export function useVisualAnalyticsSummary(
  year: string = String(new Date().getFullYear()),
  scope: string = "Corporate",
  month?: string,
  spYear?: string,
  orgFilters?: dashboardService.DashboardOrgFilters,
  enabled: boolean = false
) {
  const normScope = scope === "hq" ? "HQ" : scope === "store" ? "Store" : "Corporate"
  return useQuery({
    queryKey: [
      "visualAnalyticsSummary",
      year,
      normScope,
      month,
      spYear,
      orgFilters?.division || "",
      orgFilters?.department || "",
      orgFilters?.storeType || "",
      orgFilters?.regional || "",
    ],
    queryFn: () =>
      dashboardService.getDashboardSummary(year, normScope, month, spYear, false, orgFilters),
    enabled,
    placeholderData: (previousData) => previousData,
  })
}

export function useReportingPeriods() {
  return useQuery({
    queryKey: ["reportingPeriods"],
    queryFn: dashboardService.getReportingPeriods,
  })
}

export function useDivisions(search?: string) {
  return useQuery({
    queryKey: ["divisions", search],
    queryFn: () => orgService.getDivisions(search),
  })
}

export function useDepartments(search?: string) {
  return useQuery({
    queryKey: ["departments", search],
    queryFn: () => orgService.getDepartments(search),
  })
}
