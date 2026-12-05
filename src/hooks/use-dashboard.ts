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
