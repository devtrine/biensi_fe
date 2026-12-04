import type { MainDashboardResponse, TurnoverReasonItem } from "../types/dashboard"

const TURNOVER_TYPE_LABELS = new Set([
  "VOLUNTARY",
  "INVOLUNTARY",
  "NONVOLUNTARY",
  "NON-VOLUNTARY",
  "NON VOLUNTARY",
  "SUKARELA",
  "PERUSAHAAN",
  "-",
])

const TURNOVER_COLORS = [
  "#C8102E",
  "#F59E0B",
  "#3B82F6",
  "#8B5CF6",
  "#64748B",
  "#0EA5E9",
  "#10B981",
]

export interface ResolvedTurnoverReason {
  reason: string
  count: number
  voluntaryCount: number
  involuntaryCount: number
  pct: number
  color: string
}

export interface ResolvedTurnoverMetrics {
  turnoverNum: number
  turnoverRateDisplay: string
  isTurnoverOptimal: boolean
  monthlyTurnoverCount: number
  hasTurnoverMovements: boolean
  voluntaryPct: string
  nonVoluntaryPct: string
  reasons: ResolvedTurnoverReason[]
}

/**
 * Normalizes a turnover reason label and guards against movement type labels leaking as reasons.
 */
export function normalizeTurnoverReasonLabel(raw: unknown, isVoluntary: boolean): string {
  const clean = String(raw ?? "")
    .replace(/\u00A0/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase()
  if (!clean || TURNOVER_TYPE_LABELS.has(clean)) {
    return isVoluntary ? "RESIGNATION" : "LAINNYA"
  }
  return clean
}

/**
 * Resolves monthly turnover KPIs and merges Voluntary + Involuntary reasons by normalized label.
 */
export function resolveTurnoverMetrics(
  dashboardData?: Partial<MainDashboardResponse> | null
): ResolvedTurnoverMetrics {
  const turnoverKpi = dashboardData?.turnoverAndRetention?.overview?.kpi
  const rawTurnoverRate =
    dashboardData?.summary?.retention?.turnoverRate ??
    turnoverKpi?.monthlyTurnoverRate ??
    turnoverKpi?.annualTurnoverRate

  const parsedTurnoverRate = rawTurnoverRate != null ? parseFloat(String(rawTurnoverRate)) : 0
  const turnoverNum = Number.isNaN(parsedTurnoverRate) ? 0 : parsedTurnoverRate

  const turnoverRateDisplay =
    rawTurnoverRate != null && rawTurnoverRate !== ""
      ? String(rawTurnoverRate).endsWith("%")
        ? String(rawTurnoverRate)
        : `${turnoverNum.toFixed(1)}%`
      : "0.0%"

  const isTurnoverOptimal = turnoverNum <= 3.0

  const monthlyTurnoverCount = Number(turnoverKpi?.monthlyTurnover ?? 0)
  const hasTurnoverMovements = monthlyTurnoverCount > 0

  let voluntaryPct = "0.0%"
  let nonVoluntaryPct = "0.0%"

  if (hasTurnoverMovements) {
    let volNum =
      turnoverKpi?.voluntaryPercentage != null && turnoverKpi.voluntaryPercentage !== ""
        ? parseFloat(String(turnoverKpi.voluntaryPercentage))
        : NaN
    if (Number.isNaN(volNum)) {
      const volTotal = Number(turnoverKpi?.voluntaryTotal ?? turnoverKpi?.voluntaryCount ?? 0)
      volNum = (volTotal / monthlyTurnoverCount) * 100
    }
    const clampedVol = Math.min(100, Math.max(0, volNum))
    voluntaryPct = `${clampedVol.toFixed(1)}%`
    nonVoluntaryPct = `${Math.max(0, 100 - clampedVol).toFixed(1)}%`
  }

  const deepDive = dashboardData?.turnoverAndRetention?.deepDive
  const volReasons: TurnoverReasonItem[] = Array.isArray(deepDive?.voluntaryTopReasons)
    ? deepDive.voluntaryTopReasons
    : []
  const invReasons: TurnoverReasonItem[] = Array.isArray(deepDive?.involuntaryClassification)
    ? deepDive.involuntaryClassification
    : []

  const merged = new Map<
    string,
    { count: number; voluntaryCount: number; involuntaryCount: number }
  >()

  const accumulate = (items: TurnoverReasonItem[], isVoluntary: boolean) => {
    for (const item of items) {
      const count = Number(item?.count ?? 0)
      if (!Number.isFinite(count) || count <= 0) continue
      const label = normalizeTurnoverReasonLabel(item?.name, isVoluntary)
      const cur = merged.get(label) || { count: 0, voluntaryCount: 0, involuntaryCount: 0 }
      cur.count += count
      if (isVoluntary) cur.voluntaryCount += count
      else cur.involuntaryCount += count
      merged.set(label, cur)
    }
  }

  accumulate(volReasons, true)
  accumulate(invReasons, false)

  const reasons: ResolvedTurnoverReason[] = Array.from(merged.entries())
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
    .map(([reason, counts], idx) => ({
      reason,
      count: counts.count,
      voluntaryCount: counts.voluntaryCount,
      involuntaryCount: counts.involuntaryCount,
      pct: hasTurnoverMovements
        ? Number(((counts.count / monthlyTurnoverCount) * 100).toFixed(1))
        : 0,
      color: TURNOVER_COLORS[idx % TURNOVER_COLORS.length],
    }))

  return {
    turnoverNum,
    turnoverRateDisplay,
    isTurnoverOptimal,
    monthlyTurnoverCount,
    hasTurnoverMovements,
    voluntaryPct,
    nonVoluntaryPct,
    reasons,
  }
}
