import React, { useState, useEffect, useRef, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import {
  BarChart2,
  Table as TableIcon,
  Layers,
  Calendar,
  ChevronDown,
  Check,
  UploadCloud,
  RefreshCw,
  AlertCircle,
  Filter,
  Download, // [FIX] Icon tombol Export Report
} from "lucide-react"
import { ExecutiveHeroMetrics } from "../../components/dashboard/ExecutiveHeroMetrics"
import { ExecutiveVisualCharts } from "../../components/dashboard/ExecutiveVisualCharts"
import { ExecutiveMetricsTable } from "../../components/dashboard/ExecutiveMetricsTable"
import { AccessDeniedCard } from "../../components/ui/AccessDeniedCard"
import { useCurrentUser } from "../../hooks/use-auth"
import { hasPermission } from "../../lib/permissions"
import {
  useDashboardSummary,
  useVisualAnalyticsSummary,
  useDivisions,
  useDepartments,
  useReportingPeriods,
} from "../../hooks/use-dashboard"
import { usePersistedState } from "../../hooks/use-persisted-state"
import { exportDashboardReport } from "../../services/dashboard.service" // [FIX] Export Excel & PDF
import { MONTH_OPTIONS } from "../../lib/months"
import type { CostBreakdownItem } from "../../types/dashboard"
import type { Department, Division } from "../../types/employee"

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const { data: currentUser } = useCurrentUser()
  const canViewDashboard = hasPermission(currentUser, "dashboard", "view")
  const canAccessImport =
    hasPermission(currentUser, "import", "create") ||
    hasPermission(currentUser, "import", "view")
  const modulePermissions = useMemo(
    () => ({
      employees: hasPermission(currentUser, "employees", "view"),
      productivity: hasPermission(currentUser, "productivity", "view"),
      turnover: hasPermission(currentUser, "turnover", "view"),
      attendance: hasPermission(currentUser, "attendance", "view"),
      disciplinary: hasPermission(currentUser, "disciplinary", "view"),
      industrialRelation: hasPermission(currentUser, "industrialRelation", "view"),
      recruitment: hasPermission(currentUser, "recruitment", "view"),
      compliance: hasPermission(currentUser, "compliance", "view"),
      canExport: hasPermission(currentUser, "dashboard", "export"),
    }),
    [currentUser]
  )
  const hasAnyContentPermission =
    modulePermissions.employees ||
    modulePermissions.productivity ||
    modulePermissions.turnover ||
    modulePermissions.attendance ||
    modulePermissions.disciplinary ||
    modulePermissions.industrialRelation ||
    modulePermissions.recruitment ||
    modulePermissions.compliance
  const currentCalendarYear = new Date().getFullYear()
  const [activeTab, setActiveTab] = usePersistedState<"visual" | "matrix" | "both">(
    "biensi:filter:dashboard:tab",
    "both",
    (v): v is "visual" | "matrix" | "both" => v === "visual" || v === "matrix" || v === "both"
  )
  const [selectedYear, setSelectedYear] = usePersistedState<string>(
    "biensi:filter:dashboard:year",
    () => String(currentCalendarYear),
    (v): v is string => typeof v === "string" && /^\d{4}$/.test(v)
  )
  const [selectedMonth, setSelectedMonth] = usePersistedState<string>(
    "biensi:filter:dashboard:month",
    () => String(new Date().getMonth() + 1),
    (v): v is string => typeof v === "string" && Number(v) >= 1 && Number(v) <= 12
  )
  const [selectedScope, setSelectedScope] = usePersistedState<"corporate" | "hq" | "store">(
    "biensi:filter:dashboard:scope",
    "corporate",
    (v): v is "corporate" | "hq" | "store" => v === "corporate" || v === "hq" || v === "store"
  )
  const [spYearFilter, setSpYearFilter] = usePersistedState<string>(
    "biensi:filter:dashboard:spYear",
    "ALL",
    (v): v is string => typeof v === "string" && v.length > 0
  )
  const [departmentFilter, setDepartmentFilter] = usePersistedState<string>(
    "biensi:filter:dashboard:department",
    "Semua Departemen",
    (v): v is string => typeof v === "string"
  )
  const [divisionFilter, setDivisionFilter] = usePersistedState<string>(
    "biensi:filter:dashboard:division",
    "Semua Divisi",
    (v): v is string => typeof v === "string"
  )
  const [storeTypeFilter, setStoreTypeFilter] = usePersistedState<string>(
    "biensi:filter:dashboard:storeType",
    "Semua Tipe Store",
    (v): v is string => typeof v === "string"
  )
  const [regionalFilter, setRegionalFilter] = usePersistedState<string>(
    "biensi:filter:dashboard:regional",
    "Semua Area (Barat & Timur)",
    (v): v is string => typeof v === "string"
  )

  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false)
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false)
  const yearDropdownRef = useRef<HTMLDivElement>(null)
  const monthDropdownRef = useRef<HTMLDivElement>(null)

  const { data: reportingPeriods } = useReportingPeriods()

  const availableMonthsSet = useMemo(() => {
    const yr = Number(selectedYear)
    const set = new Set<string>()
    ;(reportingPeriods || []).forEach((p) => {
      if (Number(p.year) === yr && p.month) {
        set.add(String(p.month))
      }
    })
    return set
  }, [reportingPeriods, selectedYear])

  const availableMonthOptions = useMemo(
    () => MONTH_OPTIONS.filter((m) => availableMonthsSet.has(m.id)),
    [availableMonthsSet]
  )

  useEffect(() => {
    if (availableMonthsSet.size === 0) return
    if (!availableMonthsSet.has(selectedMonth)) {
      const sorted = Array.from(availableMonthsSet)
        .map(Number)
        .sort((a, b) => b - a)
      if (sorted.length > 0) {
        setSelectedMonth(String(sorted[0]))
      }
    }
  }, [availableMonthsSet, selectedMonth, setSelectedMonth])

  const {
    data: dashboardResponse,
    isLoading,
    isError,
    error: dashboardError,
    refetch,
  } = useDashboardSummary(
    selectedYear,
    selectedScope,
    selectedMonth,
    spYearFilter,
    modulePermissions.attendance
  )

  const isHqFilterDisabled = selectedScope === "store"
  const isStoreFilterDisabled = selectedScope === "hq"

  const effectiveDivision =
    !isHqFilterDisabled && divisionFilter && divisionFilter !== "Semua Divisi"
      ? divisionFilter
      : undefined
  const effectiveDepartment =
    !isHqFilterDisabled && departmentFilter && departmentFilter !== "Semua Departemen"
      ? departmentFilter
      : undefined
  const effectiveStoreType =
    !isStoreFilterDisabled && storeTypeFilter && storeTypeFilter !== "Semua Tipe Store"
      ? storeTypeFilter
      : undefined
  const effectiveRegional =
    !isStoreFilterDisabled && regionalFilter && regionalFilter !== "Semua Area (Barat & Timur)"
      ? regionalFilter
      : undefined

  const isAnyFilterActive = Boolean(
    effectiveDivision || effectiveDepartment || effectiveStoreType || effectiveRegional
  )

  const orgFiltersPayload = useMemo(
    () => ({
      division: effectiveDivision,
      department: effectiveDepartment,
      storeType: effectiveStoreType,
      regional: effectiveRegional,
    }),
    [effectiveDivision, effectiveDepartment, effectiveStoreType, effectiveRegional]
  )

  const {
    data: visualAnalyticsResponse,
    isFetching: isVisualFetching,
    refetch: refetchVisual,
  } = useVisualAnalyticsSummary(
    selectedYear,
    selectedScope,
    selectedMonth,
    spYearFilter,
    orgFiltersPayload,
    isAnyFilterActive
  )

  const visualDashboardData = useMemo(() => {
    if (!isAnyFilterActive || !visualAnalyticsResponse) return dashboardResponse
    return {
      ...visualAnalyticsResponse,
      attendanceHistory:
        visualAnalyticsResponse.attendanceHistory && visualAnalyticsResponse.attendanceHistory.length > 0
          ? visualAnalyticsResponse.attendanceHistory
          : dashboardResponse?.attendanceHistory,
    }
  }, [isAnyFilterActive, visualAnalyticsResponse, dashboardResponse])

  const yearsWithDataSet = useMemo(() => {
    const set = new Set<string>()
    ;(reportingPeriods || []).forEach((p) => {
      const y = Number(p.year)
      if (Number.isInteger(y) && y >= 2020 && y <= 2100) set.add(String(y))
    })
    ;(dashboardResponse?.availableYears || []).forEach((y) => {
      const n = Number(y)
      if (Number.isInteger(n) && n >= 2020 && n <= 2100) set.add(String(n))
    })
    return set
  }, [reportingPeriods, dashboardResponse])

  const availableYears = useMemo(() => {
    if (yearsWithDataSet.size === 0) {
      return [String(currentCalendarYear)]
    }

    return Array.from(yearsWithDataSet)
      .map(Number)
      .filter((y) => Number.isInteger(y) && y >= 2020 && y <= 2100)
      .sort((a, b) => b - a)
      .map(String)
  }, [yearsWithDataSet, currentCalendarYear])

  useEffect(() => {
    if (yearsWithDataSet.size === 0) return
    if (!yearsWithDataSet.has(selectedYear)) {
      const sorted = Array.from(yearsWithDataSet)
        .map(Number)
        .sort((a, b) => b - a)
      if (sorted.length > 0) {
        setSelectedYear(String(sorted[0]))
      }
    }
  }, [yearsWithDataSet, selectedYear, setSelectedYear])

  const queryClient = useQueryClient()
  const [isManualReloading, setIsManualReloading] = useState(false)
  // [FIX] State menu & loading untuk Export Report (Excel / PDF)
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false)
  const [isExportingFormat, setIsExportingFormat] = useState<"xlsx" | "pdf" | null>(null)

  const handleExportReport = async (format: "xlsx" | "pdf") => {
    setIsExportMenuOpen(false)
    setIsExportingFormat(format)
    try {
      await exportDashboardReport(
        format,
        selectedYear,
        selectedScope,
        selectedMonth,
        spYearFilter,
        orgFiltersPayload
      )
    } finally {
      setIsExportingFormat(null)
    }
  }

  const handleManualReload = async () => {
    setIsManualReloading(true)
    try {
      await queryClient.invalidateQueries({
        queryKey: ["dashboardSummary"],
      })
      await queryClient.invalidateQueries({
        queryKey: ["visualAnalyticsSummary"],
      })
      await queryClient.invalidateQueries({
        queryKey: ["reportingPeriods"],
      })
      await Promise.all([
        refetch(),
        isAnyFilterActive ? refetchVisual() : Promise.resolve(),
        new Promise((resolve) => setTimeout(resolve, 500)),
      ])
    } finally {
      setIsManualReloading(false)
    }
  }

  const showLoading = isLoading || isManualReloading

  const hasData = useMemo(() => {
    if (!dashboardResponse) return false
    const hc = modulePermissions.employees
      ? dashboardResponse.summary?.demographics?.totalHeadcount || 0
      : 0
    const attCount = modulePermissions.attendance
      ? (dashboardResponse.summary?.attendanceByScope?.hq?.totalEmployees || 0) +
        (dashboardResponse.summary?.attendanceByScope?.store?.totalEmployees || 0)
      : 0
    const sales = modulePermissions.productivity
      ? dashboardResponse.summary?.productivity?.totalSales || 0
      : 0
    const prodQty = modulePermissions.productivity
      ? dashboardResponse.summary?.productivity?.productionProductivity?.productionQty || 0
      : 0
    const prodHistoryCount = modulePermissions.productivity
      ? dashboardResponse.productionHistory?.length || 0
      : 0
    const sp = modulePermissions.disciplinary
      ? spYearFilter === "ALL"
        ? dashboardResponse.industrialAndSp?.byYear?.find(
            (y) => Number(y.year) === Number(selectedYear)
          )?.total || 0
        : dashboardResponse.industrialAndSp?.totalSpIssued || 0
      : 0
    const comp = modulePermissions.compliance
      ? dashboardResponse.compliance?.kpi?.total ||
        dashboardResponse.industrialAndSp?.compliancePermits?.kpi?.total ||
        0
      : 0
    const turnover = modulePermissions.turnover
      ? dashboardResponse.turnoverAndRetention?.overview?.kpi?.monthlyTurnover ||
        dashboardResponse.turnoverAndRetention?.overview?.kpi?.totalYtd ||
        0
      : 0
    const disputes = modulePermissions.industrialRelation
      ? dashboardResponse.industrialAndSp?.disputes?.corporate?.total || 0
      : 0
    return (
      hc > 0 ||
      attCount > 0 ||
      sales > 0 ||
      prodQty > 0 ||
      prodHistoryCount > 0 ||
      sp > 0 ||
      comp > 0 ||
      turnover > 0 ||
      disputes > 0 ||
      modulePermissions.recruitment
    )
  }, [dashboardResponse, selectedYear, spYearFilter, modulePermissions])

  const { data: divisionsData } = useDivisions()
  const { data: departmentsData } = useDepartments()

  const availableDivisions = useMemo(() => {
    const list: Array<{ name: string; count?: number }> = []
    const costDivs = (dashboardResponse?.summary?.productivity?.costByDivision || []).filter(
      (d: CostBreakdownItem) => d.name && d.name.toUpperCase() !== "UNCATEGORIZED"
    )
    const demoDivs = dashboardResponse?.summary?.demographics?.distribution?.byDivision || {}

    if (costDivs.length > 0) {
      costDivs.forEach((d: CostBreakdownItem) => {
        list.push({ name: d.name, count: d.headcount })
      })
    } else if (Object.keys(demoDivs).length > 0) {
      Object.entries(demoDivs).forEach(([name, count]) => {
        if (name.toUpperCase() !== "UNCATEGORIZED") {
          list.push({ name, count: Number(count) })
        }
      })
    } else if (divisionsData && divisionsData.length > 0) {
      divisionsData.forEach((d: Division) => {
        list.push({ name: d.name })
      })
    }
    return list
  }, [dashboardResponse, divisionsData])

  const availableDepartments = useMemo(() => {
    const list: Array<{ name: string; count?: number; parentDivision?: string }> = []
    const costDepts = (dashboardResponse?.summary?.productivity?.costByDepartment || []).filter(
      (d: CostBreakdownItem) => d.name && d.name.toUpperCase() !== "UNCATEGORIZED"
    )

    const hasDivisionSelected = Boolean(divisionFilter && divisionFilter !== "Semua Divisi")
    let source = costDepts
    if (hasDivisionSelected) {
      const cleanDiv = divisionFilter.split("(")[0].trim().toUpperCase()
      source = costDepts.filter((d: CostBreakdownItem) => (d.parentDivision || "").toUpperCase() === cleanDiv)
    }

    if (source.length > 0) {
      source.forEach((d: CostBreakdownItem) => {
        list.push({ name: d.name, count: d.headcount, parentDivision: d.parentDivision })
      })
    } else if (!hasDivisionSelected) {
      const demoDepts = dashboardResponse?.summary?.demographics?.distribution?.byDepartment || {}
      if (Object.keys(demoDepts).length > 0) {
        Object.entries(demoDepts).forEach(([name, count]) => {
          if (name.toUpperCase() !== "UNCATEGORIZED") {
            list.push({ name, count: Number(count) })
          }
        })
      } else if (departmentsData && departmentsData.length > 0) {
        departmentsData.forEach((d: Department) => {
          list.push({ name: d.name })
        })
      }
    }
    return list
  }, [dashboardResponse, divisionFilter, departmentsData])

  const regionalComparison = dashboardResponse?.storePerformance?.regionalComparison as
    | Record<string, { storeCount?: number }>
    | undefined
  const baratStoreCount = regionalComparison?.BARAT?.storeCount
  const timurStoreCount = regionalComparison?.TIMUR?.storeCount

  const handleResetFilters = () => {
    setDivisionFilter("Semua Divisi")
    setDepartmentFilter("Semua Departemen")
    setStoreTypeFilter("Semua Tipe Store")
    setRegionalFilter("Semua Area (Barat & Timur)")
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(target)) {
        setIsYearDropdownOpen(false)
      }
      if (monthDropdownRef.current && !monthDropdownRef.current.contains(target)) {
        setIsMonthDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const selectedMonthObj = MONTH_OPTIONS.find((m) => m.id === selectedMonth)
  const selectedMonthName = selectedMonthObj?.name || `Bulan ${selectedMonth}`
  const selectedMonthLabel = selectedMonthName

  const isDashboardForbidden =
    !canViewDashboard || (dashboardError as { response?: { status?: number } } | null)?.response?.status === 403

  if (isDashboardForbidden) {
    return (
      <AccessDeniedCard
        title="Akses Dashboard Terbatas"
        description="Peran akun Anda tidak memiliki izin untuk melihat Dashboard Eksekutif & KPI."
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-heading">
              HR EXECUTIVE DASHBOARD
            </h1>
          </div>
          <p className="text-sm sm:text-base text-slate-600 mt-1 max-w-3xl leading-relaxed">
            <strong className="text-slate-900 font-semibold">Pelaporan Bulanan (Monthly Reporting)</strong> PT Biensi Fesyenindo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canAccessImport && (
            <button
              type="button"
              onClick={() => navigate("/import")}
              className="flex items-center gap-2 px-3.5 py-2 bg-[#c8102e] hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow-xs cursor-pointer transition-all"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Impor Excel</span>
            </button>
          )}

          {/* [FIX] Tombol Export Report (Excel / PDF) mengikuti filter aktif */}
          {modulePermissions.canExport && Boolean(dashboardResponse) && (
            <div className="relative">
              <button
                type="button"
                disabled={isExportingFormat !== null}
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-xl text-sm font-bold shadow-xs cursor-pointer transition-all"
              >
                <Download className="w-4 h-4" />
                <span>{isExportingFormat ? `Mengekspor ${isExportingFormat.toUpperCase()}...` : "Export Report"}</span>
                <ChevronDown className="w-4 h-4 text-slate-300" />
              </button>
              {isExportMenuOpen && (
                <div className="absolute right-0 sm:left-0 sm:right-auto mt-1.5 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => handleExportReport("xlsx")}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="text-xs font-bold text-slate-900">Export Excel (.xlsx)</div>
                    <div className="text-[11px] text-slate-500">Data lengkap multi-sheet</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportReport("pdf")}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="text-xs font-bold text-slate-900">Export PDF (.pdf)</div>
                    <div className="text-[11px] text-slate-500">Executive resume siap presentasi</div>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="relative" ref={monthDropdownRef}>
            <button
              type="button"
              onClick={() => {
                setIsMonthDropdownOpen((prev) => !prev)
                setIsYearDropdownOpen(false)
              }}
              className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 shadow-2xs transition-all cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#c8102e]" />
              <span>{selectedMonthLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isMonthDropdownOpen ? "rotate-180 text-slate-700" : ""
                  }`}
              />
            </button>

            {isMonthDropdownOpen && (
              <div className="absolute right-0 sm:left-0 sm:right-auto mt-1.5 w-52 max-h-64 overflow-y-auto bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100">
                {availableMonthOptions.length > 0 ? (
                  availableMonthOptions.map((m) => {
                    const isSelected = selectedMonth === m.id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedMonth(m.id)
                          setIsMonthDropdownOpen(false)
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium transition-colors text-left cursor-pointer ${isSelected
                          ? "bg-slate-900 text-white font-bold"
                          : "text-slate-700 hover:bg-slate-50"
                          }`}
                      >
                        <span>{m.name}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-white" />
                        )}
                      </button>
                    )
                  })
                ) : (
                  <div className="px-3.5 py-2 text-xs text-slate-400">
                    Belum ada data bulan untuk tahun ini
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="relative" ref={yearDropdownRef}>
            <button
              type="button"
              onClick={() => {
                setIsYearDropdownOpen((prev) => !prev)
                setIsMonthDropdownOpen(false)
              }}
              className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-800 shadow-2xs transition-all cursor-pointer"
            >
              <span>{selectedYear}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isYearDropdownOpen ? "rotate-180 text-slate-700" : ""
                  }`}
              />
            </button>

            {isYearDropdownOpen && (
              <div className="absolute right-0 sm:left-0 sm:right-auto mt-1.5 w-40 max-h-64 overflow-y-auto bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100">
                {availableYears.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => {
                      setSelectedYear(year)
                      if (spYearFilter !== "ALL") {
                        setSpYearFilter(year)
                      }
                      setIsYearDropdownOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2 text-sm font-mono transition-colors text-left cursor-pointer ${selectedYear === year
                      ? "bg-slate-900 text-white font-bold"
                      : "text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    <span>{year}</span>
                    {selectedYear === year && (
                      <Check className="w-4 h-4 text-white" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 text-sm font-medium">
            <button
              type="button"
              onClick={() => setSelectedScope("corporate")}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${selectedScope === "corporate"
                ? "bg-white text-slate-900 shadow-xs font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
                }`}
            >
              Corporate
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedScope("hq")
                setStoreTypeFilter("Semua Tipe Store")
                setRegionalFilter("Semua Area (Barat & Timur)")
              }}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${selectedScope === "hq"
                ? "bg-white text-slate-900 shadow-xs font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
                }`}
            >
              HQ (Pusat)
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedScope("store")
                setDivisionFilter("Semua Divisi")
                setDepartmentFilter("Semua Departemen")
              }}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${selectedScope === "store"
                ? "bg-white text-slate-900 shadow-xs font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
                }`}
            >
              Store (Ritel)
            </button>
          </div>

          <button
            type="button"
            onClick={handleManualReload}
            title="Muat ulang data dashboard"
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-700 shadow-2xs transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${showLoading ? "animate-spin text-[#c8102e]" : ""}`} />
          </button>
        </div>
      </div>

      <div className="bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-100/80 rounded-xl border border-slate-200/80 text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("visual")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${activeTab === "visual"
              ? "bg-white text-slate-900 font-bold shadow-xs"
              : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <BarChart2 className="w-4 h-4 text-[#C8102E]" />
            <span>Tampilan Visual (Visual Charts)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("matrix")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${activeTab === "matrix"
              ? "bg-white text-slate-900 font-bold shadow-xs"
              : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <TableIcon className="w-4 h-4 text-slate-700" />
            <span>Matriks Metrik</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("both")}
            className={`hidden md:flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all cursor-pointer ${activeTab === "both"
              ? "bg-white text-slate-900 font-bold shadow-xs"
              : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <Layers className="w-4 h-4 text-slate-700" />
            <span>Lengkap </span>
          </button>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-600 font-mono">
          <span>
            Skop: <strong className="text-slate-900 uppercase">{selectedScope}</strong> • Periode: <strong className="text-slate-900">{selectedMonthLabel} {selectedYear}</strong>
          </span>
        </div>
      </div>

      <div className="bg-white p-4.5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-[#c8102e]" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Filter Organisasi & Segmentasi Operasional:
            </span>
          </div>
          {isAnyFilterActive && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-bold text-[#c8102e] hover:text-red-700 cursor-pointer flex items-center gap-1 transition-colors"
            >
              <span>✕ Reset Semua Filter</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end text-sm">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              DIVISI HQ
            </label>
            <select
              value={isHqFilterDisabled ? "Semua Divisi" : divisionFilter}
              disabled={isHqFilterDisabled}
              onChange={(e) => {
                const val = e.target.value
                setDivisionFilter(val)
                setDepartmentFilter("Semua Departemen")
                if (val !== "Semua Divisi") {
                  setStoreTypeFilter("Semua Tipe Store")
                  setRegionalFilter("Semua Area (Barat & Timur)")
                }
              }}
              className={`w-full px-3 py-2 text-sm font-medium border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 ${
                isHqFilterDisabled
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-slate-50 text-slate-800 cursor-pointer"
              }`}
            >
              <option value="Semua Divisi">Semua Divisi</option>
              {availableDivisions.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}{d.count != null ? ` (${d.count} Org)` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              DEPARTEMEN HQ
            </label>
            <select
              value={isHqFilterDisabled ? "Semua Departemen" : departmentFilter}
              disabled={isHqFilterDisabled}
              onChange={(e) => {
                const val = e.target.value
                setDepartmentFilter(val)
                if (val !== "Semua Departemen") {
                  setStoreTypeFilter("Semua Tipe Store")
                  setRegionalFilter("Semua Area (Barat & Timur)")
                }
              }}
              className={`w-full px-3 py-2 text-sm font-medium border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 ${
                isHqFilterDisabled
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-slate-50 text-slate-800 cursor-pointer"
              }`}
            >
              <option value="Semua Departemen">Semua Departemen</option>
              {availableDepartments.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}{d.count != null ? ` (${d.count} Org)` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              TIPE STORE RITEL
            </label>
            <select
              value={isStoreFilterDisabled ? "Semua Tipe Store" : storeTypeFilter}
              disabled={isStoreFilterDisabled}
              onChange={(e) => {
                const val = e.target.value
                setStoreTypeFilter(val)
                if (val !== "Semua Tipe Store") {
                  setDivisionFilter("Semua Divisi")
                  setDepartmentFilter("Semua Departemen")
                }
              }}
              className={`w-full px-3 py-2 text-sm font-medium border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 ${
                isStoreFilterDisabled
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-slate-50 text-slate-800 cursor-pointer"
              }`}
            >
              <option value="Semua Tipe Store">Semua Tipe Store</option>
              <option value="Family Store (FS)">Family Store (FS)</option>
              <option value="Showroom (Mall)">Showroom (Mall)</option>
              <option value="Counter (Dept Store/YDS)">Counter (Dept Store/YDS)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              AREA REGIONAL STORE
            </label>
            <select
              value={isStoreFilterDisabled ? "Semua Area (Barat & Timur)" : regionalFilter}
              disabled={isStoreFilterDisabled}
              onChange={(e) => {
                const val = e.target.value
                setRegionalFilter(val)
                if (val !== "Semua Area (Barat & Timur)") {
                  setDivisionFilter("Semua Divisi")
                  setDepartmentFilter("Semua Departemen")
                }
              }}
              className={`w-full px-3 py-2 text-sm font-medium border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 ${
                isStoreFilterDisabled
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-slate-50 text-slate-800 cursor-pointer"
              }`}
            >
              <option value="Semua Area (Barat & Timur)">Semua Area (Barat & Timur)</option>
              <option value="Area Regional Barat">
                Area Regional Barat{baratStoreCount != null ? ` (${baratStoreCount} Store)` : ""}
              </option>
              <option value="Area Regional Timur">
                Area Regional Timur{timurStoreCount != null ? ` (${timurStoreCount} Store)` : ""}
              </option>
            </select>
          </div>
        </div>
        {(isHqFilterDisabled || isStoreFilterDisabled) && (
          <p className="text-[11px] text-slate-500 font-medium">
            {isHqFilterDisabled
              ? "Filter Divisi & Departemen HQ dinonaktifkan pada skop Store (Ritel)."
              : "Filter Tipe Store & Area Regional dinonaktifkan pada skop HQ (Pusat)."}
          </p>
        )}
      </div>

      {showLoading && (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 shadow-2xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl text-[#c8102e] mx-auto flex items-center justify-center">
            <RefreshCw className="w-10 h-10 animate-spin text-[#c8102e]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              Memuat Data Dashboard Eksekutif...
            </h3>
            <p className="text-xs text-slate-500">
              Mengambil metrik KPI jika tersedia.
            </p>
          </div>
        </div>
      )}

      {!showLoading && !hasAnyContentPermission && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-2xs text-center space-y-2">
          <h3 className="text-base font-black text-slate-900 font-heading">
            Belum Ada Modul Data yang Diaktifkan
          </h3>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Peran akun Anda memiliki akses ke Dashboard, tetapi belum ada modul metrik yang diizinkan untuk ditampilkan. Hubungi Super Admin untuk mengatur hak akses peran.
          </p>
        </div>
      )}

      {!showLoading && hasAnyContentPermission && (isError || !dashboardResponse || !hasData) && (
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-2xs text-center space-y-4">
          <div className="w-14 h-auto rounded-2xl text-red-600 mx-auto flex items-center justify-center shadow-xs">
            <AlertCircle className="w-10 h-10" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900 font-heading">
              Data Belum Tersedia untuk {selectedMonthName} {selectedYear}
            </h3>
            <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
              Silakan pilih bulan yang bertanda aktif pada pilihan periode atau impor berkas Excel terlebih dahulu untuk menampilkan data.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {canAccessImport && (
              <button
                onClick={() => navigate("/import")}
                className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#c8102e] hover:bg-red-700 rounded-xl shadow-xs cursor-pointer transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Impor Berkas Excel</span>
              </button>
            )}
            <button
              onClick={handleManualReload}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 border border-red-500/40 rounded-xl cursor-pointer transition-colors"
            >
              Coba Muat Ulang
            </button>
          </div>
        </div>
      )}

      {!showLoading && hasAnyContentPermission && dashboardResponse && hasData && (
        <>
          <ExecutiveHeroMetrics
            selectedYear={selectedYear}
            selectedScope={selectedScope}
            dashboardData={dashboardResponse}
            permissions={modulePermissions}
          />

          <div className={activeTab === "both" ? "space-y-8" : undefined}>
            {(activeTab === "visual" || activeTab === "both") && (
              <ExecutiveVisualCharts
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                selectedMonthName={selectedMonthName}
                selectedScope={selectedScope}
                dashboardData={visualDashboardData}
                divisionFilter={effectiveDivision}
                departmentFilter={effectiveDepartment}
                storeTypeFilter={effectiveStoreType}
                regionalFilter={effectiveRegional}
                isAnyFilterActive={isAnyFilterActive}
                isFilterLoading={isAnyFilterActive && isVisualFetching}
                spYearFilter={spYearFilter}
                onSpYearFilterChange={setSpYearFilter}
                permissions={modulePermissions}
              />
            )}

            {(activeTab === "matrix" || activeTab === "both") && (
              <ExecutiveMetricsTable
                selectedYear={selectedYear}
                selectedScope={selectedScope}
                dashboardData={dashboardResponse}
                spYearFilter={spYearFilter}
                onSpYearFilterChange={setSpYearFilter}
                permissions={modulePermissions}
              />
            )}
          </div>
        </>
      )}
    </div>
  )
}