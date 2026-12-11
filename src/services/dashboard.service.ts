import { api } from "../lib/api/client"
import type { ApiResponse } from "../types/api"
import type { AttendanceAggregateItem, MainDashboardResponse } from "../types/dashboard"

export interface ReportingPeriodItem {
  id: string
  year: number
  month: number
  periodStart: string
  periodEnd: string
}

export interface DashboardOrgFilters {
  division?: string
  department?: string
  storeType?: string
  regional?: string
}

export async function getDashboardSummary(
  year: string = String(new Date().getFullYear()),
  scope: string = "Corporate",
  month?: string,
  spYear?: string,
  includeAttendance: boolean = true,
  orgFilters?: DashboardOrgFilters
): Promise<MainDashboardResponse | null> {
  try {
    const params = new URLSearchParams()
    if (year) params.append("year", year)
    if (scope) params.append("scope", scope)

    if (month) params.append("month", month)
    if (spYear) params.append("spYear", spYear)
    if (orgFilters?.division) params.append("division", orgFilters.division)
    if (orgFilters?.department) params.append("department", orgFilters.department)
    if (orgFilters?.storeType) params.append("storeType", orgFilters.storeType)
    if (orgFilters?.regional) params.append("regional", orgFilters.regional)

    const [summaryRes, attHistoryRes] = await Promise.all([
      api.get<ApiResponse<MainDashboardResponse>>(
        `/dashboard/summary?${params.toString()}`
      ),
      includeAttendance
        ? api
            .get<ApiResponse<AttendanceAggregateItem[]>>("/reporting-monthly/attendance")
            .catch(() => null)
        : Promise.resolve(null),
    ])

    const mainData = summaryRes.data?.data || null
    if (!mainData) return null

    mainData.attendanceHistory = Array.isArray(attHistoryRes?.data?.data)
      ? attHistoryRes!.data.data
      : []

    return mainData
  } catch {
    return null
  }
}

export async function getReportingPeriods(): Promise<ReportingPeriodItem[]> {
  try {
    const { data } = await api.get<ApiResponse<ReportingPeriodItem[]>>("/reporting-monthly")
    return Array.isArray(data?.data) ? data.data : []
  } catch {
    return []
  }
}
