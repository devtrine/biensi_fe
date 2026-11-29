import type {
  MainDashboardResponse,
  ProductionProductivity,
  Productivity,
  ScopeGroup,
  StorePerformanceOverview,
} from "../types/dashboard"

export type DashboardScope = "corporate" | "hq" | "store"

export interface ScopeProductivityResolved {
  revenuePerFte: number
  payrollMultiplier: number
  labourCostRatioPct: number
  labourCostRatioFormatted: string
  actualCost: number
  budgetCost: number
  avgEmploymentCost: number
}

export interface ResolvedProductivityMetrics {
  active: ScopeProductivityResolved & {
    totalSales: number
    totalEmployees: number
    salesGrowth: number | null
  }
  corporate: ScopeProductivityResolved
  hq: ScopeProductivityResolved
  store: ScopeProductivityResolved
  totalSales: number
  totalAllEmployees: number
  isCostRedacted: boolean
}

export interface ResolvedProductionMetrics {
  productionHeadcount: number
  totalHeadcount: number
  productionQty: number
  outputPerProductionEmployee: number
  outputPerTotalEmployee: number
  ratioText: string
  ratioDecimal: number
  targetDecimal: number
  isTargetAchieved: boolean
  hasProductionData: boolean
}

export function parseNumericMetric(val: unknown): number {
  if (val === null || val === undefined || val === "") return 0
  if (typeof val === "number") return Number.isFinite(val) ? val : 0
  const parsed = parseFloat(String(val).replace(/%/g, "").trim())
  return Number.isFinite(parsed) ? parsed : 0
}

function resolveScopeProductivity(
  scopeGroup: ScopeGroup | undefined,
  fallbackProd: Productivity | undefined,
  storeOverview: StorePerformanceOverview | undefined,
  totalSales: number,
  isCostRedacted: boolean,
  isCorporateScope: boolean
): ScopeProductivityResolved {
  const scProd = scopeGroup?.productivity
  const useFallback = Boolean(fallbackProd)

  let revenuePerFte = parseNumericMetric(scProd?.revenuePerFte)
  if (revenuePerFte <= 0 && useFallback) {
    revenuePerFte = parseNumericMetric(fallbackProd?.revenuePerFte)
  }
  if (revenuePerFte <= 0 && isCorporateScope && storeOverview?.revenuePerFte) {
    revenuePerFte = parseNumericMetric(storeOverview.revenuePerFte)
  }

  let actualCost = isCostRedacted ? 0 : parseNumericMetric(scProd?.actualCost)
  if (!isCostRedacted && actualCost <= 0 && useFallback) {
    actualCost = parseNumericMetric(fallbackProd?.totalActualCost)
  }
  if (!isCostRedacted && actualCost <= 0 && isCorporateScope && storeOverview?.totalLabourCost) {
    actualCost = parseNumericMetric(storeOverview.totalLabourCost)
  }

  let budgetCost = isCostRedacted ? 0 : parseNumericMetric(scProd?.budgetCost)
  if (!isCostRedacted && budgetCost <= 0 && useFallback) {
    budgetCost = parseNumericMetric(fallbackProd?.totalBudgetCost)
  }

  let payrollMultiplier = isCostRedacted ? 0 : parseNumericMetric(scProd?.payrollMultiplier)
  if (!isCostRedacted && payrollMultiplier <= 0 && useFallback) {
    payrollMultiplier = parseNumericMetric(fallbackProd?.payrollMultiplier)
  }
  if (
    !isCostRedacted &&
    payrollMultiplier <= 0 &&
    isCorporateScope &&
    storeOverview?.salesToLabourCostRatio
  ) {
    payrollMultiplier = parseNumericMetric(storeOverview.salesToLabourCostRatio)
  }
  if (!isCostRedacted && payrollMultiplier <= 0 && actualCost > 0 && totalSales > 0) {
    payrollMultiplier = Number((totalSales / actualCost).toFixed(2))
  }

  let labourCostRatioPct = isCostRedacted ? 0 : parseNumericMetric(scProd?.labourCostRatio)
  if (!isCostRedacted && labourCostRatioPct <= 0 && useFallback) {
    labourCostRatioPct = parseNumericMetric(fallbackProd?.labourCostRatio)
  }
  if (
    !isCostRedacted &&
    labourCostRatioPct <= 0 &&
    isCorporateScope &&
    storeOverview?.labourCostRatio
  ) {
    labourCostRatioPct = parseNumericMetric(storeOverview.labourCostRatio)
  }
  if (!isCostRedacted && labourCostRatioPct <= 0 && totalSales > 0 && actualCost > 0) {
    labourCostRatioPct = Number(((actualCost / totalSales) * 100).toFixed(2))
  }

  let avgEmploymentCost = isCostRedacted ? 0 : parseNumericMetric(scProd?.avgEmploymentCost)
  if (!isCostRedacted && avgEmploymentCost <= 0 && useFallback) {
    avgEmploymentCost = parseNumericMetric(fallbackProd?.avgEmploymentCost)
  }
  const headcount = scopeGroup?.headcount ?? 0
  if (!isCostRedacted && avgEmploymentCost <= 0 && headcount > 0 && actualCost > 0) {
    avgEmploymentCost = Math.round(actualCost / headcount)
  }

  return {
    revenuePerFte,
    payrollMultiplier,
    labourCostRatioPct,
    labourCostRatioFormatted: `${labourCostRatioPct.toFixed(2)}%`,
    actualCost,
    budgetCost,
    avgEmploymentCost,
  }
}

export function resolveProductivityMetrics(
  dashboardData: Partial<MainDashboardResponse> | null | undefined,
  selectedScope: DashboardScope = "corporate"
): ResolvedProductivityMetrics {
  const apiDemo = dashboardData?.summary?.demographics
  const apiProd = dashboardData?.summary?.productivity as
    | (Productivity & { salesGrowth?: number | null })
    | undefined
  const scopeBreakdown = dashboardData?.summary?.scopeBreakdown
  const storeOverview = dashboardData?.storePerformance?.overview

  const corpGroup = scopeBreakdown?.corporate
  const hqGroup = scopeBreakdown?.hq
  const storeGroup = scopeBreakdown?.store

  // BE controller redacts summary.productivity.labourCostRatio & scopeBreakdown.*.productivity.labourCostRatio
  // without redacting storePerformance.overview; detect that so we never leak redacted fields.
  const isCostRedacted = Boolean(
    apiProd &&
      apiProd.labourCostRatio === undefined &&
      corpGroup?.productivity?.labourCostRatio === undefined
  )

  const totalSales =
    parseNumericMetric(apiProd?.totalSales) || parseNumericMetric(storeOverview?.totalSales)

  const totalAllEmployees =
    storeOverview?.totalEmployees ??
    corpGroup?.headcount ??
    apiDemo?.totalHeadcount ??
    0

  const corporate = resolveScopeProductivity(
    corpGroup,
    selectedScope === "corporate" ? apiProd : undefined,
    storeOverview,
    totalSales,
    isCostRedacted,
    true
  )

  const hq = resolveScopeProductivity(
    hqGroup,
    selectedScope === "hq" ? apiProd : undefined,
    undefined,
    totalSales,
    isCostRedacted,
    false
  )

  const store = resolveScopeProductivity(
    storeGroup,
    selectedScope === "store" ? apiProd : undefined,
    undefined,
    totalSales,
    isCostRedacted,
    false
  )

  const activeGroup =
    selectedScope === "hq" ? hq : selectedScope === "store" ? store : corporate

  const activeHeadcount =
    selectedScope === "hq"
      ? (hqGroup?.headcount ?? apiDemo?.hqHeadcount ?? 0)
      : selectedScope === "store"
        ? (storeGroup?.headcount ?? apiDemo?.storeHeadcount ?? 0)
        : totalAllEmployees

  const rawSalesGrowth = apiProd?.salesGrowth
  const salesGrowth =
    rawSalesGrowth !== null && rawSalesGrowth !== undefined && Number.isFinite(Number(rawSalesGrowth))
      ? Number(rawSalesGrowth)
      : null

  return {
    active: {
      ...activeGroup,
      totalSales,
      totalEmployees: activeHeadcount,
      salesGrowth,
    },
    corporate,
    hq,
    store,
    totalSales,
    totalAllEmployees,
    isCostRedacted,
  }
}

export function resolveProductionMetrics(
  dashboardData: Partial<MainDashboardResponse> | null | undefined
): ResolvedProductionMetrics {
  const apiProd = dashboardData?.summary?.productivity
  const prodProd: ProductionProductivity | undefined = apiProd?.productionProductivity
  const demographics = dashboardData?.summary?.demographics
  const corpHeadcount = dashboardData?.summary?.scopeBreakdown?.corporate?.headcount

  const supplyChainDiv = (apiProd?.costByDivision || []).find((d: unknown) => {
    if (!d || typeof d !== "object") return false
    const name = String((d as { name?: unknown }).name ?? "").toUpperCase()
    return name.includes("SUPPLY CHAIN")
  }) as { headcount?: number } | undefined

  const productionHeadcount =
    prodProd?.productionHeadcount ?? supplyChainDiv?.headcount ?? 0

  const totalHeadcount =
    prodProd?.totalHeadcount ?? corpHeadcount ?? demographics?.totalHeadcount ?? 0

  const productionQty = parseNumericMetric(prodProd?.productionQty)

  const outputPerProductionEmployee =
    prodProd?.outputPerProductionEmployee !== undefined &&
    prodProd?.outputPerProductionEmployee !== null
      ? Math.round(parseNumericMetric(prodProd.outputPerProductionEmployee))
      : productionHeadcount > 0 && productionQty > 0
        ? Math.round(productionQty / productionHeadcount)
        : 0

  const outputPerTotalEmployee =
    prodProd?.outputPerTotalEmployee !== undefined &&
    prodProd?.outputPerTotalEmployee !== null
      ? Math.round(parseNumericMetric(prodProd.outputPerTotalEmployee))
      : totalHeadcount > 0 && productionQty > 0
        ? Math.round(productionQty / totalHeadcount)
        : 0

  const ratioDecimal =
    prodProd?.ratioDecimal !== undefined && prodProd?.ratioDecimal !== null
      ? Number(parseNumericMetric(prodProd.ratioDecimal).toFixed(2))
      : totalHeadcount > 0 && productionHeadcount > 0
        ? Number((productionHeadcount / totalHeadcount).toFixed(2))
        : 0

  const ratioText =
    prodProd?.ratioText ||
    (productionHeadcount > 0 && totalHeadcount > 0
      ? `Ratio 1 : ${Math.round(totalHeadcount / productionHeadcount)}`
      : "Ratio 0 : 0")

  const targetDecimal =
    prodProd?.targetDecimal !== undefined && prodProd?.targetDecimal !== null
      ? parseNumericMetric(prodProd.targetDecimal)
      : 0.05

  const isTargetAchieved = prodProd
    ? Boolean(prodProd.isTargetAchieved)
    : productionHeadcount > 0 && ratioDecimal <= targetDecimal

  return {
    productionHeadcount,
    totalHeadcount,
    productionQty,
    outputPerProductionEmployee,
    outputPerTotalEmployee,
    ratioText,
    ratioDecimal,
    targetDecimal,
    isTargetAchieved,
    hasProductionData: productionQty > 0,
  }
}
