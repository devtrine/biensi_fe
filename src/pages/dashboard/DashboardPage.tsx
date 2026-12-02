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
} from "lucide-react"
import { ExecutiveHeroMetrics } from "../../components/dashboard/ExecutiveHeroMetrics"
import { Phase1VisualCharts } from "../../components/dashboard/Phase1VisualCharts"
import { Phase1MetricsTable } from "../../components/dashboard/Phase1MetricsTable"
import { QuickActionsModal } from "../../components/ui/QuickActionsModal"
import { AccessDeniedCard } from "../../components/ui/AccessDeniedCard"
import { useCurrentUser } from "../../hooks/use-auth"
import { hasPermission } from "../../lib/permissions"
import {
  useDashboardSummary,
  useDivisions,
  useDepartments,
  useReportingPeriods,
} from "../../hooks/use-dashboard"
import { hasPersistedKey, usePersistedState } from "../../hooks/use-persisted-state"

const MONTHS = [
  { id: "1", label: "01 - Januari", name: "Januari" },
  { id: "2", label: "02 - Februari", name: "Februari" },
  { id: "3", label: "03 - Maret", name: "Maret" },
  { id: "4", label: "04 - April", name: "April" },
  { id: "5", label: "05 - Mei", name: "Mei" },
  { id: "6", label: "06 - Juni", name: "Juni" },
  { id: "7", label: "07 - Juli", name: "Juli" },
  { id: "8", label: "08 - Agustus", name: "Agustus" },
  { id: "9", label: "09 - September", name: "September" },
  { id: "10", label: "10 - Oktober", name: "Oktober" },
  { id: "11", label: "11 - November", name: "November" },
  { id: "12", label: "12 - Desember", name: "Desember" },
]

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
  const [userManuallyPickedMonth, setUserManuallyPickedMonth] = useState(() =>
    hasPersistedKey("biensi:filter:dashboard:month")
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
  const [quickActionsOpen, setQuickActionsOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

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

  useEffect(() => {
    if (userManuallyPickedMonth || availableMonthsSet.size === 0) return
    if (!availableMonthsSet.has(selectedMonth)) {
      const sorted = Array.from(availableMonthsSet)
        .map(Number)
        .sort((a, b) => b - a)
      if (sorted.length > 0) {
        setSelectedMonth(String(sorted[0]))
      }
    }
  }, [availableMonthsSet, selectedMonth, userManuallyPickedMonth])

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

  const handleManualReload = async () => {
    setIsManualReloading(true)
    try {
      await queryClient.invalidateQueries({
        queryKey: ["dashboardSummary"],
      })
      await queryClient.invalidateQueries({
        queryKey: ["reportingPeriods"],
      })
      await Promise.all([
        refetch(),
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
        (dashboardResponse.turnoverAndRetention as any)?.overview?.kpi?.totalYtd ||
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
    const costDivs = dashboardResponse?.summary?.productivity?.costByDivision || []
    const demoDivs = dashboardResponse?.summary?.demographics?.distribution?.byDivision || {}

    if (costDivs.length > 0) {
      costDivs.forEach((d: any) => {
        list.push({ name: d.name, count: d.headcount })
      })
    } else if (Object.keys(demoDivs).length > 0) {
      Object.entries(demoDivs).forEach(([name, count]) => {
        list.push({ name, count: Number(count) })
      })
    } else if (divisionsData && divisionsData.length > 0) {
      divisionsData.forEach((d: any) => {
        list.push({ name: d.name })
      })
    }
    return list
  }, [dashboardResponse, divisionsData])

  const availableDepartments = useMemo(() => {
    const list: Array<{ name: string; count?: number; parentDivision?: string }> = []
    const costDepts = dashboardResponse?.summary?.productivity?.costByDepartment || []

    let source = costDepts
    if (divisionFilter && divisionFilter !== "Semua Divisi") {
      const cleanDiv = divisionFilter.split("(")[0].trim().toUpperCase()
      source = costDepts.filter((d: any) => (d.parentDivision || "").toUpperCase() === cleanDiv)
    }

    if (source.length > 0) {
      source.forEach((d: any) => {
        list.push({ name: d.name, count: d.headcount, parentDivision: d.parentDivision })
      })
    } else {
      const demoDepts = dashboardResponse?.summary?.demographics?.distribution?.byDepartment || {}
      if (Object.keys(demoDepts).length > 0) {
        Object.entries(demoDepts).forEach(([name, count]) => {
          list.push({ name, count: Number(count) })
        })
      } else if (departmentsData && departmentsData.length > 0) {
        departmentsData.forEach((d: any) => {
          list.push({ name: d.name })
        })
      }
    }
    return list
  }, [dashboardResponse, divisionFilter, departmentsData])

  const isAnyFilterActive =
    divisionFilter !== "Semua Divisi" ||
    departmentFilter !== "Semua Departemen" ||
    storeTypeFilter !== "Semua Tipe Store" ||
    regionalFilter !== "Semua Area (Barat & Timur)"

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

  const handleQuickActionSuccess = (name: string) => {
    setToastMessage(`Karyawan baru ${name} berhasil ditambahkan ke database!`)
    setTimeout(() => setToastMessage(null), 4000)
  }

  const selectedMonthObj = MONTHS.find((m) => m.id === selectedMonth)
  const selectedMonthLabel = selectedMonthObj?.label || `Bulan ${selectedMonth}`
  const selectedMonthName = selectedMonthObj?.name || `Bulan ${selectedMonth}`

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
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 bg-slate-900 border border-red-500/40 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 backdrop-blur-md animate-in slide-in-from-top duration-200">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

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
                {MONTHS.map((m) => {
                  const isSelected = selectedMonth === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMonth(m.id)
                        setUserManuallyPickedMonth(true)
                        setIsMonthDropdownOpen(false)
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium transition-colors text-left cursor-pointer ${isSelected
                        ? "bg-slate-900 text-white font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <span>{m.label}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-white" />
                      )}
                    </button>
                  )
                })}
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
                      setUserManuallyPickedMonth(false)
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
              onClick={() => setSelectedScope("hq")}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${selectedScope === "hq"
                ? "bg-white text-slate-900 shadow-xs font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
                }`}
            >
              HQ (Pusat)
            </button>
            <button
              type="button"
              onClick={() => setSelectedScope("store")}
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
              value={divisionFilter}
              onChange={(e) => {
                setDivisionFilter(e.target.value)
                setDepartmentFilter("Semua Departemen")
              }}
              className="w-full px-3 py-2 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 cursor-pointer"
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
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 cursor-pointer"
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
              value={storeTypeFilter}
              onChange={(e) => setStoreTypeFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 cursor-pointer"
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
              value={regionalFilter}
              onChange={(e) => setRegionalFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-red-500 cursor-pointer"
            >
              <option value="Semua Area (Barat & Timur)">Semua Area (Barat & Timur)</option>
              <option value="Area Regional Barat">Area Regional Barat (35 Store)</option>
              <option value="Area Regional Timur">Area Regional Timur (6 Store)</option>
            </select>
          </div>
        </div>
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

          {activeTab === "visual" && (
            <Phase1VisualCharts
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              selectedMonthName={selectedMonthName}
              selectedScope={selectedScope}
              dashboardData={dashboardResponse}
              divisionFilter={divisionFilter}
              departmentFilter={departmentFilter}
              storeTypeFilter={storeTypeFilter}
              regionalFilter={regionalFilter}
              spYearFilter={spYearFilter}
              onSpYearFilterChange={setSpYearFilter}
              permissions={modulePermissions}
            />
          )}

          {activeTab === "matrix" && (
            <Phase1MetricsTable
              selectedYear={selectedYear}
              selectedScope={selectedScope}
              dashboardData={dashboardResponse}
              spYearFilter={spYearFilter}
              onSpYearFilterChange={setSpYearFilter}
              permissions={modulePermissions}
            />
          )}

          {activeTab === "both" && (
            <div className="space-y-8">
              <Phase1VisualCharts
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                selectedMonthName={selectedMonthName}
                selectedScope={selectedScope}
                dashboardData={dashboardResponse}
                divisionFilter={divisionFilter}
                departmentFilter={departmentFilter}
                storeTypeFilter={storeTypeFilter}
                regionalFilter={regionalFilter}
                spYearFilter={spYearFilter}
                onSpYearFilterChange={setSpYearFilter}
                permissions={modulePermissions}
              />
              <Phase1MetricsTable
                selectedYear={selectedYear}
                selectedScope={selectedScope}
                dashboardData={dashboardResponse}
                spYearFilter={spYearFilter}
                onSpYearFilterChange={setSpYearFilter}
                permissions={modulePermissions}
              />
            </div>
          )}
        </>
      )}

      <QuickActionsModal
        isOpen={quickActionsOpen}
        onClose={() => setQuickActionsOpen(false)}
        onAddEmployeeSuccess={handleQuickActionSuccess}
      />
    </div>
  )
}