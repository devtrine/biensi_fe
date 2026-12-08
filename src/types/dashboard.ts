export interface CostBreakdownItem {
  name: string
  division?: string
  parentDivision?: string
  headcount?: number
  budgetCost?: number
  budget?: number
  actualCost?: number
  actual?: number
}

export interface HeadcountTrajectoryItem {
  year: number
  month: number
  store?: number
  hq?: number
  total?: number
}

export interface PositionGroupStat {
  avgAge?: number
  avgTenure?: number
  count?: number
}

export interface ScopeBpjsSubSummary {
  registered?: number
  registeredPct?: number
  unregisteredPct?: number
}

export interface ScopeBpjsSummary {
  total?: number
  registeredPct?: number
  unregisteredPct?: number
  registeredTK?: number
  registeredKes?: number
  registeredEither?: number
  registeredTKPct?: number
  unregisteredTKPct?: number
  registeredKesPct?: number
  unregisteredKesPct?: number
  ketenagakerjaan?: ScopeBpjsSubSummary
  kesehatan?: ScopeBpjsSubSummary
}

export interface StoreLeaderboardItem {
  storeName: string
  storeType?: string
  region?: string
  netSales?: number
  labourCostRatio?: string
}

export interface RecruitmentScopeMetrics {
  requested?: number
  fulfilled?: number
  rate?: string | number
  avgTimeToHire?: number
  costPerHire?: number
  turnoverUnder1Year?: number
}

export interface RecruitmentMetrics {
  fulfilled?: number
  target?: number
  avgTimeToHire?: number
  costPerHire?: number
  turnoverUnder1Year?: number
  byScope?: {
    corporate?: RecruitmentScopeMetrics
    hq?: RecruitmentScopeMetrics
    store?: RecruitmentScopeMetrics
  }
}

export interface KpiScopeMetrics {
  total?: number
  completed?: number
}

export interface KpiMetrics {
  total?: number
  completed?: number
  completionRate?: string | number
  byScope?: {
    corporate?: KpiScopeMetrics
    hq?: KpiScopeMetrics
    store?: KpiScopeMetrics
  }
}

export interface Demographics {
  totalHeadcount: number
  hqHeadcount: number
  storeHeadcount: number
  avgAgeAtPeriod: number
  avgAge?: number
  avgTenureYears: number
  avgTenure?: number
  headcountGrowth?: number | string | null
  leaderToStaffRatio: string
  leaderStaffRatio?: string
  headcountTrajectory?: HeadcountTrajectoryItem[]
  distribution: {
    byDivision?: Record<string, number>
    byDepartment?: Record<string, number>
    byGender?: Record<string, number | undefined>
    byEmploymentType?: Record<string, number>
    byEmployeeLevel?: Record<string, number> | Array<{ level: string; count: number; percentage?: number }>
    byAgeBracket?: ScopeGroup["byAgeBracket"]
    byTenureBracket?: ScopeGroup["byTenureBracket"]
  }
}

export interface ProductionProductivity {
  productionHeadcount: number
  totalHeadcount: number
  ratioText: string
  ratioDecimal: number
  targetDecimal: number
  isTargetAchieved: boolean
  productionQty?: number
  outputPerProductionEmployee?: number
  outputPerTotalEmployee?: number
}

export interface Productivity {
  totalBudgetCost: number
  totalActualCost: number
  totalSales: number
  labourCostRatio: string
  revenuePerFte: string | number
  payrollMultiplier: number
  avgEmploymentCost: number
  productionProductivity?: ProductionProductivity
  cmtRatio?: string
  cmtRatioDecimal?: string | number
  cmtTargetAchieved?: boolean
  cmtEfficiency?: number
  cmtFte?: number
  onTimeOutput?: number
  salesPerFte?: number
  salesMultiplier?: number
  payrollToSalesRatio?: number
  salesGrowth?: number | null
  costByDivision?: CostBreakdownItem[]
  costByDepartment?: CostBreakdownItem[]
  costByEmploymentType?: CostBreakdownItem[]
}

export interface ScopeGroup {
  headcount: number
  avgAge: number
  avgTenure: number
  leaderToStaffRatio: string
  byGender?: {
    "LAKI-LAKI"?: number
    LAKI_LAKI?: number
    PEREMPUAN?: number
    [key: string]: number | undefined
  }
  byAgeBracket?: {
    under21?: number
    age21To25?: number
    age26To30?: number
    age31To40?: number
    age40To50?: number
    age50To60?: number
    over60?: number
    over40?: number
  }
  byTenureBracket?: {
    under1Year?: number
    tenure1To3Years?: number
    year1To3?: number
    tenure3To5Years?: number
    year3To5?: number
    tenure5To7Years?: number
    tenure7To10Years?: number
    over10Years?: number
    over5Years?: number
  }
  byPositionGroup?: {
    staff?: PositionGroupStat
    leader?: PositionGroupStat
    management?: PositionGroupStat
  }
  byEmployeeLevel14?: Record<string, number>
  bpjs?: ScopeBpjsSummary
  byLevelStandard?: {
    bodPlus?: number
    manager?: number
    associateManager?: number
    lead?: number
    associateLead?: number
    teamLeader?: number
    staffCrew?: number
  }
  byEmploymentStandard?: {
    pkwtt?: number
    pkwt?: number
    partTime?: number
    internship?: number
    // Tambahan status karyawan non-reguler dari backend agar tidak tergabung ke Internship
    perbantuan?: number
    borongan?: number
    mitra?: number
  }
  budgetBreakdown?: {
    source: string
    total: number
    byDivision: Record<string, number>
    byDepartment: Record<string, number>
    byEmploymentType: Record<string, number>
  }
  productivity?: {
    budgetCost: number
    actualCost: number
    labourCostRatio: string
    revenuePerFte: number
    payrollMultiplier: number
    avgEmploymentCost: number
  }
}

export interface ScopeBreakdown {
  corporate: ScopeGroup
  hq: ScopeGroup
  store: ScopeGroup
}

export interface TurnoverReasonItem {
  name: string
  count: number
}

export interface TurnoverScopeSplit {
  total: number
  voluntary: number
  nonVoluntary: number
  voluntaryPct: string
  nonVoluntaryPct: string
}

export interface TurnoverRecentLog {
  name: string
  position: string
  unit?: string
  reason: string
  effectiveDate: string
  tenure: string
  clearanceStatus: string
}

export interface TurnoverDeepDive {
  voluntaryTopReasons: TurnoverReasonItem[]
  involuntaryClassification: TurnoverReasonItem[]
  recentLogs?: TurnoverRecentLog[]
}

export interface TurnoverOverview {
  kpi: {
    monthlyTurnover: number
    totalYtd?: number
    ytdTurnover?: number
    voluntaryTotal?: number
    voluntaryCount?: number
    involuntaryCount?: number
    voluntaryPercentage?: string
    monthlyTurnoverRate?: string
    annualTurnoverRate?: string
    turnoverRate?: string
  }
  monthlyTrend?: Array<{ month: string; voluntary: number; nonVoluntary: number }>
  positionSpeed?: TurnoverReasonItem[]
  scopeBreakdown?: {
    corporate: TurnoverScopeSplit
    hq: TurnoverScopeSplit
    store: TurnoverScopeSplit
  }
  trend?: {
    monthly: Array<{ month: string; voluntary: number; nonVoluntary: number }>
  }
}

export interface TurnoverAndRetention {
  overview?: TurnoverOverview
  deepDive?: TurnoverDeepDive
  contractWatch?: {
    expiringCount?: number
    expiringByScope?: {
      corporate: number
      hq: number
      store: number
    }
    expiringList?: Array<Record<string, unknown>>
  }
  [key: string]: unknown
}

export interface ComplianceScopeSummary {
  total: number
  patuh: number
  akanJatuhTempo: number
  kadaluarsa: number
  wlkp: number
  pp: number
  k3: number
}

export interface ComplianceItem {
  id: string
  storeId: string | null
  isHq: boolean
  area: string
  description: string
  entity: string
  entityName: string
  location: string
  validFrom: string | null
  validUntil: string | null
  pic: string
  remainingDays: number
  notes: string
  status: string
}

export interface CompliancePermits {
  kpi: {
    total: number
    patuh: number
    akanJatuhTempo: number
    kadaluarsa: number
  }
  byType: {
    wlkp: number
    pp: number
    k3: number
    lainnya: number
  }
  byScope: {
    corporate: ComplianceScopeSummary
    hq: ComplianceScopeSummary
    store: ComplianceScopeSummary
  }
  tableData: ComplianceItem[]
}

export interface AttendanceAggregateItem {
  id?: string
  periodId?: string
  scope?: "HQ" | "STORE" | string
  totalEmployees: number
  sickCount: number
  permissionCount: number
  annualLeaveCount: number
  absentCount: number
  workingDays: number
  attendanceRate: number | string
  period?: {
    id: string
    year: number
    month: number
  }
}

export interface SpScopeSummary {
  total: number
  spAktif?: number
  spNonAktif?: number
  tataTertib: number
  nonTataTertib: number
  sp1?: number
  sp2?: number
  sp3?: number
  barat?: number
  timur?: number
}

export interface SpByYearItem {
  year: number
  total: number
  spAktif: number
  spNonAktif: number
  store: number
  hq: number
  tataTertib: number
  nonTataTertib: number
  detail?: {
    corporate: SpScopeSummary
    store: SpScopeSummary
    hq: SpScopeSummary
  }
}

export interface IndustrialAndSp {
  spFilterYear?: "ALL" | number
  totalSpIssued: number
  corporateSp?: SpScopeSummary
  storeSp: SpScopeSummary
  hqSp: SpScopeSummary
  allTimeSp?: {
    corporate: SpScopeSummary
    store: SpScopeSummary
    hq: SpScopeSummary
  }
  byYear?: SpByYearItem[]
  disputes: {
    corporate: { total: number; selesai: number; bipartit: number; mediasi: number; phi?: number }
    hq: { total: number; selesai: number; bipartit: number; mediasi: number; phi?: number }
    store: { total: number; selesai: number; bipartit: number; mediasi: number; phi?: number }
    trend?: string | number
  }
  overdueContracts?: {
    corporate: number
    hq: number
    store: number
  }
  compliancePermits?: CompliancePermits
}

export interface DashboardSummary {
  period?: {
    id: string
    year: number
    month: number
  }
  demographics?: Demographics
  productivity?: Productivity
  scopeBreakdown?: ScopeBreakdown
  headcountTrajectory?: HeadcountTrajectoryItem[]
  attendanceByScope?: {
    hq?: AttendanceAggregateItem | null
    store?: AttendanceAggregateItem | null
  }
  retention?: {
    totalResigned: number
    turnoverRate: string
    annualTurnoverRate: string
  }
  turnoverAndRetention?: TurnoverAndRetention
  industrialAndSp?: IndustrialAndSp
}

export interface StorePerformanceOverview {
  totalSales: number
  targetAchievement: string
  retailAssociates: number
  totalEmployees?: number
  revenuePerFte: number
  totalLabourCost?: number
  salesToLabourCostRatio?: number
  labourCostRatio?: string
}

export interface StorePerformance {
  overview?: StorePerformanceOverview
  regionalComparison?: Record<string, unknown>
  costRatioByStoreType?: {
    familyStore?: string
    showroom?: string
    counter?: string
  }
  storeLeaderboard?: StoreLeaderboardItem[]
}

export interface ProductionHistoryItem {
  id: string
  periodId: string
  year: number
  month: number
  productionQty: number
  notes?: string | null
}

export interface MainDashboardResponse {
  filters?: {
    year: number
    month: number
    scope: string
  }
  availableYears?: number[]
  headcountTrajectory?: HeadcountTrajectoryItem[]
  summary: DashboardSummary
  storePerformance?: StorePerformance
  turnoverAndRetention?: TurnoverAndRetention
  industrialAndSp?: IndustrialAndSp
  compliance?: CompliancePermits
  recruitment?: RecruitmentMetrics
  kpi?: KpiMetrics
  attendanceHistory?: AttendanceAggregateItem[]
  productionHistory?: ProductionHistoryItem[]
}
