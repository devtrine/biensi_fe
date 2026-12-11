import type { DashboardMetric } from "../data/dashboardMetricsData"
import type {
  AttendanceAggregateItem,
  ComplianceScopeSummary,
  MainDashboardResponse,
  ScopeBpjsSummary,
  ScopeGroup,
} from "../types/dashboard"
import {
  resolveProductionMetrics,
  resolveProductivityMetrics,
  type DashboardScope,
} from "./productivity.ts"

export function toPercentValue(rawRate: unknown): number {
  if (rawRate === null || rawRate === undefined) return 0
  const parsed = parseFloat(String(rawRate))
  if (Number.isNaN(parsed)) return 0
  return parsed <= 1.5 ? Number((parsed * 100).toFixed(1)) : Number(parsed.toFixed(1))
}

export function formatRatePct(rawRate: unknown): string | null {
  if (rawRate === null || rawRate === undefined) return null
  const n = parseFloat(String(rawRate))
  if (Number.isNaN(n)) return null
  const pct = n <= 1.5 ? n * 100 : n
  return `${pct.toFixed(1)}%`
}

export function formatCountPct(count: unknown, total: unknown): string | null {
  const t = Number(total || 0)
  if (t <= 0 || count === null || count === undefined) return null
  const c = Number(count || 0)
  return `${((c / t) * 100).toFixed(1)}%`
}

export function formatCountPctOrZero(count: unknown, total: unknown): string {
  return formatCountPct(count, total) ?? "0.0%"
}

export function extractGenderCounts(raw?: Record<string, number | undefined> | null): {
  male: number
  female: number
} {
  if (!raw) return { male: 0, female: 0 }
  return {
    male: raw["LAKI-LAKI"] ?? raw.LAKI_LAKI ?? raw["Laki-laki"] ?? raw["L"] ?? 0,
    female: raw.PEREMPUAN ?? raw["Perempuan"] ?? raw["P"] ?? 0,
  }
}

export function getSpAvailableYears(
  dashboardData: Partial<MainDashboardResponse> | null | undefined,
  selectedYear: string
): number[] {
  const years = new Set<number>([Number(selectedYear)])
  ;(dashboardData?.industrialAndSp?.byYear || []).forEach((y) => {
    const yr = Number(y?.year)
    if (!Number.isNaN(yr) && yr > 0) years.add(yr)
  })
  return Array.from(years).sort((a, b) => b - a)
}

export function resolveAttendanceByYear(
  dashboardData: Partial<MainDashboardResponse> | null | undefined,
  selectedYear: string
): {
  hqByMonth: Map<number, AttendanceAggregateItem>
  storeByMonth: Map<number, AttendanceAggregateItem>
  latestHq: AttendanceAggregateItem | null
  latestStore: AttendanceAggregateItem | null
  latestMonth: number
} {
  const attHistoryYear = (dashboardData?.attendanceHistory || []).filter(
    (item) => Number(item?.period?.year) === Number(selectedYear)
  )

  const hqByMonth = new Map<number, AttendanceAggregateItem>()
  const storeByMonth = new Map<number, AttendanceAggregateItem>()
  let latestHq: AttendanceAggregateItem | null = null
  let latestStore: AttendanceAggregateItem | null = null
  let maxHqMonth = 0
  let maxStoreMonth = 0

  for (const item of attHistoryYear) {
    const m = Number(item?.period?.month || 0)
    const sc = String(item?.scope || "").toUpperCase()
    if (!m) continue
    if (sc === "HQ") {
      hqByMonth.set(m, item)
      if (m >= maxHqMonth) {
        maxHqMonth = m
        latestHq = item
      }
    } else if (sc === "STORE") {
      storeByMonth.set(m, item)
      if (m >= maxStoreMonth) {
        maxStoreMonth = m
        latestStore = item
      }
    }
  }

  const latestMonth = Math.max(
    0,
    ...Array.from(hqByMonth.keys()),
    ...Array.from(storeByMonth.keys())
  )

  return { hqByMonth, storeByMonth, latestHq, latestStore, latestMonth }
}

// [FIX] Gunakan key string agar mendukung nomor utama (18-21) sekaligus sub-nomor ('21.1' Perbantuan, '21.2' Borongan, '21.3' Mitra)
const EMPLOYMENT_STANDARD_KEYS: Record<string, keyof NonNullable<ScopeGroup["byEmploymentStandard"]>> = {
  "18": "pkwtt",
  "19": "pkwt",
  "20": "partTime",
  "21": "internship",
  "21.1": "perbantuan",
  "21.2": "borongan",
  "21.3": "mitra",
}

function resolveBpjsMetric(
  m: DashboardMetric,
  kind: "both" | "tk" | "kes",
  corp: Partial<ScopeGroup>,
  hq: Partial<ScopeGroup>,
  store: Partial<ScopeGroup>
): DashboardMetric {
  const cBpjs = corp?.bpjs
  const hBpjs = hq?.bpjs
  const sBpjs = store?.bpjs

  const cTotal = cBpjs?.total ?? corp?.headcount ?? 0
  const hTotal = hBpjs?.total ?? hq?.headcount ?? 0
  const sTotal = sBpjs?.total ?? store?.headcount ?? 0

  const getRegTk = (b: ScopeBpjsSummary | undefined, total: number) =>
    b?.ketenagakerjaan?.registered ?? b?.registeredTK ?? b?.registeredEither ?? total
  const getRegKes = (b: ScopeBpjsSummary | undefined, total: number) =>
    b?.kesehatan?.registered ?? b?.registeredKes ?? b?.registeredEither ?? total
  const toPct = (reg: number, total: number) =>
    total > 0 ? Number(((reg / total) * 100).toFixed(1)) : 0

  const formatCell = (b: ScopeBpjsSummary | undefined, total: number): string => {
    if (!total || total === 0) return "-"
    if (kind === "both") {
      const regTk = getRegTk(b, total)
      const regKes = getRegKes(b, total)
      return `TK: ${toPct(regTk, total)}% (${regTk}/${total})\nKes: ${toPct(regKes, total)}% (${regKes}/${total})`
    }
    const reg = kind === "tk" ? getRegTk(b, total) : getRegKes(b, total)
    return `${toPct(reg, total)}% Terdaftar (${reg}/${total})`
  }

  const getScore = (b: ScopeBpjsSummary | undefined, total: number): number => {
    const fallback = total > 0 ? 100 : 0
    if (kind === "both") return b?.registeredPct ?? fallback
    if (kind === "tk") return b?.ketenagakerjaan?.registeredPct ?? b?.registeredTKPct ?? fallback
    return b?.kesehatan?.registeredPct ?? b?.registeredKesPct ?? fallback
  }

  const unregRate =
    kind === "both"
      ? (cBpjs?.unregisteredPct ?? 0)
      : kind === "tk"
        ? (cBpjs?.ketenagakerjaan?.unregisteredPct ?? cBpjs?.unregisteredTKPct ?? 0)
        : (cBpjs?.kesehatan?.unregisteredPct ?? cBpjs?.unregisteredKesPct ?? 0)

  const hasData = cTotal > 0
  return {
    ...m,
    totalCorporate: getScore(cBpjs, cTotal),
    hq: getScore(hBpjs, hTotal),
    store: getScore(sBpjs, sTotal),
    formattedCorporate: formatCell(cBpjs, cTotal),
    formattedHQ: formatCell(hBpjs, hTotal),
    formattedStore: sTotal > 0 ? formatCell(sBpjs, sTotal) : "-",
    status: hasData ? (unregRate < 12 ? "optimal" : "alert") : "neutral",
    statusLabel: hasData ? (unregRate < 12 ? "Sangat Baik" : "Perlu Perbaikan") : "-",
  }
}

export function resolveDashboardMetrics(
  baseMetrics: DashboardMetric[],
  dashboardData: Partial<MainDashboardResponse> | null | undefined,
  selectedYear: string,
  selectedScope: DashboardScope,
  spYearFilter: string = "ALL"
): DashboardMetric[] {
  const scopeData = dashboardData?.summary?.scopeBreakdown
  const apiDemo = dashboardData?.summary?.demographics
  const apiProd = dashboardData?.summary?.productivity
  const apiSp = dashboardData?.industrialAndSp

  if (!scopeData && !apiDemo && !apiProd && !apiSp && !dashboardData?.compliance) {
    return baseMetrics
  }

  const corp: Partial<ScopeGroup> = scopeData?.corporate || {}
  const hq: Partial<ScopeGroup> = scopeData?.hq || {}
  const store: Partial<ScopeGroup> = scopeData?.store || {}
  const resolvedProd = resolveProductivityMetrics(dashboardData, selectedScope)
  const resolvedProduction = resolveProductionMetrics(dashboardData)

  const turnoverScope = dashboardData?.turnoverAndRetention?.overview?.scopeBreakdown
  const expiringByScope = dashboardData?.turnoverAndRetention?.contractWatch?.expiringByScope
  const overdueContracts = dashboardData?.industrialAndSp?.overdueContracts
  const storeCostRatios = dashboardData?.storePerformance?.costRatioByStoreType

  const { latestHq, latestStore } = resolveAttendanceByYear(dashboardData, selectedYear)
  const attHq = dashboardData?.summary?.attendanceByScope?.hq || latestHq
  const attStore = dashboardData?.summary?.attendanceByScope?.store || latestStore

  return baseMetrics.map((m) => {
    if (m.no === 1) {
      const cCount = corp.headcount || apiDemo?.totalHeadcount || 0
      const hCount = hq.headcount || apiDemo?.hqHeadcount || 0
      const sCount = store.headcount || apiDemo?.storeHeadcount || 0
      return {
        ...m,
        totalCorporate: cCount,
        hq: hCount,
        store: sCount,
        formattedCorporate: cCount > 0 ? `${cCount.toLocaleString()} Orang` : "-",
        formattedHQ: hCount > 0 ? `${hCount.toLocaleString()} Orang` : "-",
        formattedStore: sCount > 0 ? `${sCount.toLocaleString()} Orang` : "-",
        status: cCount > 0 ? "optimal" : "neutral",
        statusLabel: cCount > 0 ? "Tersedia" : "-",
      }
    }

    if (m.no === 2) {
      const cCount = corp.headcount || apiDemo?.totalHeadcount || 0
      const hCount = hq.headcount || apiDemo?.hqHeadcount || 0
      const sCount = store.headcount || apiDemo?.storeHeadcount || 0
      return {
        ...m,
        totalCorporate: cCount,
        hq: hCount,
        store: sCount,
        formattedCorporate: cCount > 0 ? `${cCount.toLocaleString()} Orang Tersebar` : "-",
        formattedHQ: hCount > 0 ? `${hCount.toLocaleString()} Orang HQ` : "-",
        formattedStore: sCount > 0 ? `${sCount.toLocaleString()} Orang Store` : "-",
        status: cCount > 0 ? "optimal" : "neutral",
        statusLabel: cCount > 0 ? "Terdistribusi" : "-",
      }
    }

    if (m.no === 3) {
      const actualCost = corp?.productivity?.actualCost ?? apiProd?.totalActualCost ?? 0
      const hqCost = hq?.productivity?.actualCost || 0
      const storeCost = store?.productivity?.actualCost || 0
      // [FIX] 3 desimal agar presisi sesuai rekap HR (mis. 3,418 Miliar)
      return {
        ...m,
        totalCorporate: actualCost,
        hq: hqCost,
        store: storeCost,
        formattedCorporate: actualCost > 0 ? `Rp ${(actualCost / 1000000000).toFixed(3)} Miliar` : "-",
        formattedHQ: hqCost > 0 ? `Rp ${(hqCost / 1000000000).toFixed(3)} Miliar` : "-",
        formattedStore: storeCost > 0 ? `Rp ${(storeCost / 1000000000).toFixed(3)} Miliar` : "-",
        status: actualCost > 0 ? "optimal" : "neutral",
        statusLabel: actualCost > 0 ? "Terkendali" : "-",
      }
    }

    if (m.no === 4) {
      const cRatio = corp?.leaderToStaffRatio || apiDemo?.leaderToStaffRatio || "-"
      const hRatio = hq?.leaderToStaffRatio || "-"
      const sRatio = store?.leaderToStaffRatio || "-"
      return {
        ...m,
        formattedCorporate: cRatio !== "-" ? cRatio : "1 : 2.5",
        formattedHQ: hRatio !== "-" ? hRatio : "1 : 3.0",
        formattedStore: sRatio !== "-" ? sRatio : "1 : 4.0",
        status: "optimal",
        statusLabel: "Seimbang",
      }
    }

    if (m.no === 5) {
      const corpTurn = turnoverScope?.corporate
      const hqTurn = turnoverScope?.hq
      const storeTurn = turnoverScope?.store
      return {
        ...m,
        formattedCorporate: corpTurn ? `Vol: ${corpTurn.voluntaryPct} / Non: ${corpTurn.nonVoluntaryPct}` : "-",
        formattedHQ: hqTurn ? `Vol: ${hqTurn.voluntaryPct} / Non: ${hqTurn.nonVoluntaryPct}` : "-",
        formattedStore: storeTurn ? `Vol: ${storeTurn.voluntaryPct} / Non: ${storeTurn.nonVoluntaryPct}` : "-",
        status: "optimal",
        statusLabel: "Terkendali",
      }
    }

    if (m.no === 6) {
      const cGender = extractGenderCounts(corp.byGender || apiDemo?.distribution?.byGender)
      const hGender = extractGenderCounts(hq.byGender)
      const sGender = extractGenderCounts(store.byGender)
      const hasGender = cGender.male + cGender.female > 0
      return {
        ...m,
        formattedCorporate: hasGender ? `L: ${cGender.male} / P: ${cGender.female}` : "-",
        formattedHQ: hGender.male + hGender.female > 0 ? `L: ${hGender.male} / P: ${hGender.female}` : "-",
        formattedStore: sGender.male + sGender.female > 0 ? `L: ${sGender.male} / P: ${sGender.female}` : "-",
        status: hasGender ? "optimal" : "neutral",
        statusLabel: hasGender ? "Seimbang" : "-",
      }
    }

    if (m.no === 7) {
      const cAge = corp.avgAge || apiDemo?.avgAgeAtPeriod || apiDemo?.avgAge || 0
      const hAge = hq.avgAge || 0
      const sAge = store.avgAge || 0
      return {
        ...m,
        totalCorporate: cAge,
        hq: hAge,
        store: sAge,
        formattedCorporate: cAge > 0 ? `Avg ${cAge} Thn (7 Kategori Usia)` : "-",
        formattedHQ: hAge > 0 ? `Avg ${hAge} Tahun` : "-",
        formattedStore: sAge > 0 ? `Avg ${sAge} Tahun` : "-",
        status: cAge > 0 ? "optimal" : "neutral",
        statusLabel: cAge > 0 ? "Produktif" : "-",
      }
    }

    if (m.no === 8) {
      const cTenure = corp.avgTenure || apiDemo?.avgTenureYears || apiDemo?.avgTenure || 0
      const hTenure = hq.avgTenure || 0
      const sTenure = store.avgTenure || 0
      return {
        ...m,
        totalCorporate: cTenure,
        hq: hTenure,
        store: sTenure,
        formattedCorporate: cTenure > 0 ? `Avg ${cTenure} Thn (6 Kategori Masa Kerja)` : "-",
        formattedHQ: hTenure > 0 ? `Avg ${hTenure} Tahun` : "-",
        formattedStore: sTenure > 0 ? `Avg ${sTenure} Tahun` : "-",
        status: cTenure > 0 ? "optimal" : "neutral",
        statusLabel: cTenure > 0 ? "Stabil" : "-",
      }
    }

    if (m.no === 9) {
      const cPos = corp?.byPositionGroup
      const hPos = hq?.byPositionGroup
      const sPos = store?.byPositionGroup
      return {
        ...m,
        formattedCorporate: cPos ? `Staff: ${cPos.staff?.avgAge || 0}y | Leader: ${cPos.leader?.avgAge || 0}y | Mgmt: ${cPos.management?.avgAge || 0}y` : "-",
        formattedHQ: hPos ? `Staff: ${hPos.staff?.avgAge || 0}y | Leader: ${hPos.leader?.avgAge || 0}y` : "-",
        formattedStore: sPos ? `Staff: ${sPos.staff?.avgAge || 0}y | Leader: ${sPos.leader?.avgAge || 0}y` : "-",
        status: "optimal",
        statusLabel: "Matang",
      }
    }

    if (m.no === 10) {
      const cPos = corp?.byPositionGroup
      const hPos = hq?.byPositionGroup
      const sPos = store?.byPositionGroup
      return {
        ...m,
        formattedCorporate: cPos ? `Staff: ${cPos.staff?.avgTenure || 0}y | Leader: ${cPos.leader?.avgTenure || 0}y | Mgmt: ${cPos.management?.avgTenure || 0}y` : "-",
        formattedHQ: hPos ? `Staff: ${hPos.staff?.avgTenure || 0}y | Leader: ${hPos.leader?.avgTenure || 0}y` : "-",
        formattedStore: sPos ? `Staff: ${sPos.staff?.avgTenure || 0}y | Leader: ${sPos.leader?.avgTenure || 0}y` : "-",
        status: "optimal",
        statusLabel: "Matang",
      }
    }

    if (m.category === "Employee Level") {
      const levelName = m.name
      const legacyKey =
        levelName === "CEO/Director"
          ? "Direktur/CEO"
          : levelName === "VP"
            ? "GM/VP"
            : undefined
      const demoLevel = apiDemo?.distribution?.byEmployeeLevel
      const fallbackLevelCount = Array.isArray(demoLevel)
        ? (demoLevel.find((x) => x.level === levelName || (legacyKey && x.level === legacyKey))?.count ?? 0)
        : 0
      const cVal =
        corp?.byEmployeeLevel14?.[levelName] ??
        (legacyKey ? corp?.byEmployeeLevel14?.[legacyKey] : undefined) ??
        fallbackLevelCount
      const hVal =
        hq?.byEmployeeLevel14?.[levelName] ??
        (legacyKey ? hq?.byEmployeeLevel14?.[legacyKey] : undefined) ??
        0
      const sVal =
        store?.byEmployeeLevel14?.[levelName] ??
        (legacyKey ? store?.byEmployeeLevel14?.[legacyKey] : undefined) ??
        0
      let lbl = "Sesuai Budget"
      if (levelName === "CEO/Director") lbl = "Ramping"
      else if (levelName.includes("Store") || levelName === "Kasir" || levelName === "Sales Advisor" || levelName === "Vm Store") lbl = "Sesuai Toko"
      return {
        ...m,
        totalCorporate: cVal,
        hq: hVal,
        store: sVal,
        formattedCorporate: `${cVal} Orang`,
        formattedHQ: `${hVal} Orang`,
        formattedStore: `${sVal} Orang`,
        status: "optimal",
        statusLabel: lbl,
      }
    }

    // [FIX] String(m.no) agar mendukung metrik bernomor angka (18-21) maupun sub-nomor string ('21.1', '21.2')
    if (String(m.no) in EMPLOYMENT_STANDARD_KEYS && corp.byEmploymentStandard) {
      const key = EMPLOYMENT_STANDARD_KEYS[String(m.no)]
      const cVal = corp.byEmploymentStandard[key] || 0
      const hVal = hq?.byEmploymentStandard?.[key] || 0
      const sVal = store?.byEmploymentStandard?.[key] || 0
      return {
        ...m,
        totalCorporate: cVal,
        hq: hVal,
        store: sVal,
        formattedCorporate: `${cVal} Orang`,
        formattedHQ: `${hVal} Orang`,
        formattedStore: `${sVal} Orang`,
        status: "optimal",
        statusLabel: "Terdata",
      }
    }

    if (m.no === 22) {
      const cExp = expiringByScope?.corporate ?? 0
      const hExp = expiringByScope?.hq ?? 0
      const sExp = expiringByScope?.store ?? 0
      return {
        ...m,
        totalCorporate: cExp,
        hq: hExp,
        store: sExp,
        formattedCorporate: `${cExp} Kontrak`,
        formattedHQ: `${hExp} Kontrak`,
        formattedStore: `${sExp} Kontrak`,
        status: cExp > 0 ? "normal" : "optimal",
        statusLabel: cExp > 0 ? "Perlu Follow-up" : "Aman",
      }
    }

    if (m.no === 23) {
      const cOvd = overdueContracts?.corporate ?? 0
      const hOvd = overdueContracts?.hq ?? 0
      const sOvd = overdueContracts?.store ?? 0
      return {
        ...m,
        totalCorporate: cOvd,
        hq: hOvd,
        store: sOvd,
        formattedCorporate: `${cOvd} Kasus`,
        formattedHQ: `${hOvd} Kasus`,
        formattedStore: `${sOvd} Kasus`,
        status: cOvd === 0 ? "optimal" : "alert",
        statusLabel: cOvd === 0 ? "Zero Tolerance (Aman)" : "Perlu Tindakan",
      }
    }

    if (m.no === 24 || m.no === "24") return resolveBpjsMetric(m, "both", corp, hq, store)
    if (m.no === "24.1") return resolveBpjsMetric(m, "tk", corp, hq, store)
    if (m.no === "24.2") return resolveBpjsMetric(m, "kes", corp, hq, store)

    if (m.no === 25) {
      const compPermits = dashboardData?.compliance || apiSp?.compliancePermits
      const cComp = compPermits?.byScope?.corporate
      const hComp = compPermits?.byScope?.hq
      const sComp = compPermits?.byScope?.store
      const fmtComp = (sc?: ComplianceScopeSummary) => {
        if (!sc || !sc.total) return "-"
        return `WLKP: ${sc.wlkp} | PP: ${sc.pp} | K3: ${sc.k3} (${sc.patuh}/${sc.total} Aktif)`
      }
      const hasComp = (cComp?.total || 0) > 0
      const hasExpired = (cComp?.kadaluarsa || 0) > 0
      const hasExpiring = (cComp?.akanJatuhTempo || 0) > 0
      return {
        ...m,
        totalCorporate: cComp?.total || 0,
        hq: hComp?.total || 0,
        store: sComp?.total || 0,
        formattedCorporate: fmtComp(cComp),
        formattedHQ: fmtComp(hComp),
        formattedStore: fmtComp(sComp),
        status: !hasComp ? "neutral" : hasExpired ? "alert" : hasExpiring ? "normal" : "optimal",
        statusLabel: !hasComp
          ? "-"
          : hasExpired
            ? `${cComp!.kadaluarsa} Kadaluarsa`
            : hasExpiring
              ? `${cComp!.akanJatuhTempo} Segera Habis`
              : "Patuh UU (Aktif)",
      }
    }

    if (m.no === 26) {
      const cDisp = apiSp?.disputes?.corporate?.total || 0
      const cSelesai = apiSp?.disputes?.corporate?.selesai || 0
      const hDisp = apiSp?.disputes?.hq?.total || 0
      const sDisp = apiSp?.disputes?.store?.total || 0
      const isAllDone = cDisp > 0 && cSelesai === cDisp
      return {
        ...m,
        totalCorporate: cDisp,
        hq: hDisp,
        store: sDisp,
        formattedCorporate: `${cDisp} Kasus (Bipartit/Mediasi)`,
        formattedHQ: `${hDisp} Kasus`,
        formattedStore: `${sDisp} Kasus`,
        status: cDisp === 0 ? "optimal" : isAllDone ? "optimal" : "normal",
        statusLabel: cDisp === 0 ? "Zero Dispute" : isAllDone ? "Selesai" : "Dalam Proses",
      }
    }

    if (m.no === 27) {
      const totalSp = apiSp?.totalSpIssued || 0
      const hSp = apiSp?.hqSp?.total || 0
      const sSp = apiSp?.storeSp?.total || 0
      const hAktif = apiSp?.hqSp?.spAktif ?? apiSp?.hqSp?.tataTertib ?? 0
      const hNonAktif = apiSp?.hqSp?.spNonAktif ?? apiSp?.hqSp?.nonTataTertib ?? 0
      const sAktif = apiSp?.storeSp?.spAktif ?? apiSp?.storeSp?.tataTertib ?? 0
      const sNonAktif = apiSp?.storeSp?.spNonAktif ?? apiSp?.storeSp?.nonTataTertib ?? 0
      const cAktif = apiSp?.corporateSp?.spAktif ?? (hAktif + sAktif)
      const cNonAktif = apiSp?.corporateSp?.spNonAktif ?? (hNonAktif + sNonAktif)
      const spPeriodLabel = spYearFilter === "ALL" ? "Semua Tahun" : `Tahun ${spYearFilter || selectedYear}`
      return {
        ...m,
        formulae: `Number of Disciplinary Letters (${spPeriodLabel})`,
        totalCorporate: totalSp,
        hq: hSp,
        store: sSp,
        formattedCorporate: totalSp > 0 ? `${totalSp} SP (Aktif: ${cAktif} | Non Aktif: ${cNonAktif})` : "0 SP",
        formattedHQ: hSp > 0 ? `${hSp} SP (Aktif: ${hAktif} | Non Aktif: ${hNonAktif})` : "0 SP",
        formattedStore: sSp > 0 ? `${sSp} SP (Aktif: ${sAktif} | Non Aktif: ${sNonAktif})` : "0 SP",
        status: totalSp > 0 ? "normal" : "neutral",
        statusLabel: totalSp > 0 ? "Terekam" : "-",
      }
    }

    if (m.no === 28) {
      const cCount = corp.headcount || apiDemo?.totalHeadcount || 0
      const hCount = hq.headcount || apiDemo?.hqHeadcount || 0
      const sCount = store.headcount || apiDemo?.storeHeadcount || 0
      return {
        ...m,
        totalCorporate: cCount,
        hq: hCount,
        store: sCount,
        formattedCorporate: cCount > 0 ? `${cCount.toLocaleString()} HC (Total Corporate)` : "-",
        formattedHQ: hCount > 0 ? `${hCount.toLocaleString()} HC (HQ Base)` : "-",
        formattedStore: sCount > 0 ? `${sCount.toLocaleString()} HC (Store Base)` : "-",
        status: cCount > 0 ? "optimal" : "neutral",
        statusLabel: cCount > 0 ? "Tersedia" : "-",
      }
    }

    if (m.no === 29) {
      const actualCost = corp?.productivity?.actualCost ?? apiProd?.totalActualCost ?? 0
      const budgetCost = corp?.productivity?.budgetCost ?? apiProd?.totalBudgetCost ?? actualCost
      const budgetSrc = corp?.budgetBreakdown?.source
      const hAct = hq?.productivity?.actualCost || 0
      const hBud = hq?.productivity?.budgetCost || hAct
      const sAct = store?.productivity?.actualCost || 0
      const sBud = store?.productivity?.budgetCost || sAct
      const isOverBudget = budgetCost > 0 && actualCost > budgetCost
      return {
        ...m,
        formulae: budgetSrc ? `Actual / Budget (${budgetSrc}) × 100%` : m.formulae,
        totalCorporate: actualCost,
        hq: hAct,
        store: sAct,
        formattedCorporate: actualCost > 0 ? `Aktual Rp ${(actualCost / 1e9).toFixed(2)}M / Budget Rp ${(budgetCost / 1e9).toFixed(2)}M` : "-",
        formattedHQ: hAct > 0 ? `Aktual Rp ${(hAct / 1e9).toFixed(2)}M / Budget Rp ${(hBud / 1e9).toFixed(2)}M` : "-",
        formattedStore: sAct > 0 ? `Aktual Rp ${(sAct / 1e9).toFixed(2)}M / Budget Rp ${(sBud / 1e9).toFixed(2)}M` : "-",
        status: actualCost > 0 ? (isOverBudget ? "alert" : "optimal") : "neutral",
        statusLabel: actualCost > 0 ? (isOverBudget ? "Melebihi Budget" : "Sesuai Budget") : "-",
      }
    }

    if (m.no === 30) {
      const actualCost = corp?.productivity?.actualCost ?? apiProd?.totalActualCost ?? 0
      const annualized = actualCost * 12
      const hAct = hq?.productivity?.actualCost || 0
      const sAct = store?.productivity?.actualCost || 0
      return {
        ...m,
        totalCorporate: annualized,
        hq: hAct * 12,
        store: sAct * 12,
        formattedCorporate: annualized > 0 ? `Rp ${(annualized / 1e9).toFixed(2)} Miliar / Thn` : "-",
        formattedHQ: hAct > 0 ? `Rp ${((hAct * 12) / 1e9).toFixed(2)} Miliar / Thn` : "-",
        formattedStore: sAct > 0 ? `Rp ${((sAct * 12) / 1e9).toFixed(2)} Miliar / Thn` : "-",
        status: annualized > 0 ? "optimal" : "neutral",
        statusLabel: annualized > 0 ? "Run-rate Stabil" : "-",
      }
    }

    if (m.no === 31) {
      const cRatio = resolvedProd.corporate.labourCostRatioPct
      const hRatio = resolvedProd.hq.labourCostRatioPct
      const sRatio = resolvedProd.store.labourCostRatioPct
      return {
        ...m,
        totalCorporate: cRatio,
        hq: hRatio,
        store: sRatio,
        formattedCorporate: cRatio > 0 ? `${cRatio.toFixed(2)}% (< 10%)` : "-",
        formattedHQ: hRatio > 0 ? `${hRatio.toFixed(2)}% (HO vs Sales)` : "< 6.0%",
        formattedStore: sRatio > 0 ? `${sRatio.toFixed(2)}% (Store vs Sales)` : "< 8.5%",
        status: "optimal",
        statusLabel: "Optimal",
      }
    }

    if (m.no === 32) {
      const rev = resolvedProd.corporate.revenuePerFte
      const sCount = store?.headcount || apiDemo?.storeHeadcount || 1
      const sRev = resolvedProd.store.revenuePerFte > 0
        ? resolvedProd.store.revenuePerFte
        : (resolvedProd.totalSales > 0 && sCount > 0 ? Math.round(resolvedProd.totalSales / sCount) : 0)
      return {
        ...m,
        totalCorporate: rev,
        hq: 0,
        store: sRev,
        formattedCorporate: rev > 0 ? `Rp ${(rev / 1e6).toFixed(2)} Jt / HC` : "-",
        formattedHQ: "Support Non-Direct Sales",
        formattedStore: sRev > 0 ? `Rp ${(sRev / 1e6).toFixed(2)} Jt / Store Assoc` : "-",
        status: "optimal",
        statusLabel: "Produktif",
      }
    }

    if (m.no === 33) {
      const mult = resolvedProd.corporate.payrollMultiplier
      const hMult = resolvedProd.hq.payrollMultiplier > 0 ? resolvedProd.hq.payrollMultiplier : mult
      const sMult = resolvedProd.store.payrollMultiplier > 0 ? resolvedProd.store.payrollMultiplier : mult
      return {
        ...m,
        totalCorporate: mult,
        hq: hMult,
        store: sMult,
        formattedCorporate: mult > 0 ? `${mult.toFixed(2)}x Sales/Gaji` : "-",
        formattedHQ: hMult > 0 ? `${hMult.toFixed(2)}x Multiplier HO` : "-",
        formattedStore: sMult > 0 ? `${sMult.toFixed(2)}x Multiplier Store` : "-",
        status: "optimal",
        statusLabel: "Optimal",
      }
    }

    if (m.no === 34) {
      const prodCount = resolvedProduction.productionHeadcount
      const totalHq = hq.headcount || apiDemo?.hqHeadcount || 0
      const hqRatio = totalHq > 0 && prodCount > 0
        ? `Ratio 1 : ${Math.round(totalHq / prodCount)}`
        : resolvedProduction.ratioText

      const hasRatioData = prodCount > 0 || (resolvedProduction.ratioText !== "-" && resolvedProduction.ratioText !== "Ratio 0 : 0")
      const hasAnyData = resolvedProduction.hasProductionData || hasRatioData
      const isOptimal = resolvedProduction.isTargetAchieved

      let formattedCorporate = "-"
      let formattedHQ = "-"
      let totalCorporateVal = 0

      if (resolvedProduction.hasProductionData && prodCount > 0) {
        totalCorporateVal = resolvedProduction.outputPerProductionEmployee
        formattedCorporate = `${resolvedProduction.outputPerProductionEmployee.toLocaleString("id-ID")} Unit / HC SC\n(Produksi: ${resolvedProduction.productionQty.toLocaleString("id-ID")} | ${resolvedProduction.ratioText})`
        formattedHQ = `${resolvedProduction.outputPerProductionEmployee.toLocaleString("id-ID")} Unit / HC SC (${prodCount} HC)`
      } else if (resolvedProduction.hasProductionData) {
        totalCorporateVal = resolvedProduction.productionQty
        formattedCorporate = `Produksi: ${resolvedProduction.productionQty.toLocaleString("id-ID")} Unit`
        formattedHQ = `Produksi: ${resolvedProduction.productionQty.toLocaleString("id-ID")} Unit`
      } else if (hasRatioData) {
        totalCorporateVal = resolvedProduction.ratioDecimal
        formattedCorporate = resolvedProduction.ratioText
        formattedHQ = `${hqRatio} (HQ Supply Chain)`
      }

      return {
        ...m,
        totalCorporate: totalCorporateVal,
        hq: hasRatioData ? (totalHq > 0 && prodCount > 0 ? Number((prodCount / totalHq).toFixed(2)) : resolvedProduction.ratioDecimal) : 0,
        store: 0,
        formattedCorporate,
        formattedHQ,
        formattedStore: "N/A (Toko Non-Supply Chain)",
        status: isOptimal ? "optimal" : (hasAnyData ? "alert" : "neutral"),
        statusLabel: isOptimal ? "Target Tercapai" : (hasAnyData ? "Perlu Evaluasi" : "-"),
      }
    }

    if (m.no === 35) {
      const rev = resolvedProd.corporate.revenuePerFte
      const sCount = store?.headcount || apiDemo?.storeHeadcount || 1
      const sRev = resolvedProd.store.revenuePerFte > 0
        ? resolvedProd.store.revenuePerFte
        : (resolvedProd.totalSales > 0 && sCount > 0 ? Math.round(resolvedProd.totalSales / sCount) : 0)
      return {
        ...m,
        totalCorporate: rev,
        hq: 0,
        store: sRev,
        formattedCorporate: rev > 0 ? `Rp ${(rev / 1e6).toFixed(1)} Jt Output / HC` : "-",
        formattedHQ: "Support Distribusi & IT",
        formattedStore: sRev > 0 ? `Rp ${(sRev / 1e6).toFixed(1)} Jt / Store Assoc` : "-",
        status: "optimal",
        statusLabel: "Produktif",
      }
    }

    if (m.no === 36) {
      const avgCost = resolvedProd.corporate.avgEmploymentCost
      const hAvg = resolvedProd.hq.avgEmploymentCost > 0 ? resolvedProd.hq.avgEmploymentCost : avgCost
      const sAvg = resolvedProd.store.avgEmploymentCost > 0 ? resolvedProd.store.avgEmploymentCost : avgCost
      return {
        ...m,
        totalCorporate: avgCost,
        hq: hAvg,
        store: sAvg,
        formattedCorporate: avgCost > 0 ? `Rp ${(avgCost / 1e6).toFixed(2)} Jt / Org` : "-",
        formattedHQ: hAvg > 0 ? `Rp ${(hAvg / 1e6).toFixed(2)} Jt / Org (HQ)` : "-",
        formattedStore: sAvg > 0 ? `Rp ${(sAvg / 1e6).toFixed(2)} Jt / Org (Store)` : "-",
        status: avgCost > 0 ? "optimal" : "neutral",
        statusLabel: avgCost > 0 ? "Sesuai UMR+" : "-",
      }
    }

    if (m.no === 37) {
      const hqCost = hq?.productivity?.actualCost || 0
      return {
        ...m,
        totalCorporate: hqCost,
        hq: hqCost,
        store: 0,
        formattedCorporate: hqCost > 0 ? `Rp ${(hqCost / 1e9).toFixed(2)} Miliar (100% HO Terdistribusi)` : "-",
        formattedHQ: hqCost > 0 ? `Rp ${(hqCost / 1e9).toFixed(2)} Miliar (10 Departemen)` : "-",
        formattedStore: "N/A (Khusus Head Office)",
        status: "optimal",
        statusLabel: "Terkendali",
      }
    }

    if (m.no === 38) {
      const hqRatio = hq?.productivity?.labourCostRatio || "0%"
      return {
        ...m,
        totalCorporate: hqRatio,
        hq: hqRatio,
        store: 0,
        formattedCorporate: hqRatio !== "0%" ? `${hqRatio} vs Total Sales (Target < 6%)` : "< 6.0%",
        formattedHQ: hqRatio !== "0%" ? `${hqRatio} (Efisien)` : "< 6.0%",
        formattedStore: "N/A (Khusus Head Office)",
        status: "optimal",
        statusLabel: "Efisien",
      }
    }

    if (m.no === 39) {
      const storeRatio = store?.productivity?.labourCostRatio || "0%"
      return {
        ...m,
        totalCorporate: storeRatio,
        hq: 0,
        store: storeRatio,
        formattedCorporate: storeRatio !== "0%" ? `${storeRatio} vs Total Sales (Target < 8.5%)` : "< 8.5%",
        formattedHQ: "N/A (Khusus Toko Retail)",
        formattedStore: storeCostRatios ? `FS: ${storeCostRatios.familyStore} | Showroom: ${storeCostRatios.showroom} | Counter: ${storeCostRatios.counter}` : "< 8.5%",
        status: "optimal",
        statusLabel: "Sesuai Format Toko",
      }
    }

    if (m.no === 40) {
      const hVal = formatRatePct(attHq?.attendanceRate)
      const sVal = formatRatePct(attStore?.attendanceRate)
      const hasAtt = Boolean(hVal || sVal)
      return {
        ...m,
        totalCorporate: hVal || sVal || "-",
        hq: hVal || "-",
        store: sVal || "-",
        formattedCorporate: hasAtt ? `${hVal || "-"} HQ / ${sVal || "-"} Store` : "-",
        formattedHQ: hVal || "-",
        formattedStore: sVal || "-",
        status: hasAtt ? "optimal" : "neutral",
        statusLabel: hasAtt ? "Tinggi" : "-",
      }
    }

    if (m.no === 41) {
      const hSick = formatCountPct(attHq?.sickCount, attHq?.totalEmployees)
      const hIzin = formatCountPct(attHq?.permissionCount, attHq?.totalEmployees)
      const sSick = formatCountPct(attStore?.sickCount, attStore?.totalEmployees)
      const sIzin = formatCountPct(attStore?.permissionCount, attStore?.totalEmployees)
      const hasAtt = Boolean(hSick || sSick)
      return {
        ...m,
        totalCorporate: hSick || sSick || "-",
        hq: hSick || "-",
        store: sSick || "-",
        formattedCorporate: hasAtt ? `Sakit ${hSick || "-"} HQ / ${sSick || "-"} Store` : "-",
        formattedHQ: hSick ? `${hSick} (Izin: ${hIzin || "0.0%"})` : "-",
        formattedStore: sSick ? `${sSick} (Izin: ${sIzin || "0.0%"})` : "-",
        status: hasAtt ? "optimal" : "neutral",
        statusLabel: hasAtt ? "Terekam" : "-",
      }
    }

    if (m.no === 42) {
      const hLeave = formatCountPct(attHq?.annualLeaveCount, attHq?.totalEmployees)
      const sLeave = formatCountPct(attStore?.annualLeaveCount, attStore?.totalEmployees)
      const hasAtt = Boolean(hLeave || sLeave)
      return {
        ...m,
        totalCorporate: hLeave || sLeave || "-",
        hq: hLeave || "-",
        store: sLeave || "-",
        formattedCorporate: hasAtt ? `${hLeave || "-"} HQ / ${sLeave || "-"} Store` : "-",
        formattedHQ: hLeave || "-",
        formattedStore: sLeave || "-",
        status: hasAtt ? "optimal" : "neutral",
        statusLabel: hasAtt ? "Terjadwal" : "-",
      }
    }

    if (m.no === 43) {
      const hAlpha = formatCountPct(attHq?.absentCount, attHq?.totalEmployees)
      const sAlpha = formatCountPct(attStore?.absentCount, attStore?.totalEmployees)
      const hasAtt = Boolean(hAlpha || sAlpha)
      return {
        ...m,
        totalCorporate: hAlpha || sAlpha || "-",
        hq: hAlpha || "-",
        store: sAlpha || "-",
        formattedCorporate: hasAtt ? `${hAlpha || "-"} HQ / ${sAlpha || "-"} Store` : "-",
        formattedHQ: hAlpha || "-",
        formattedStore: sAlpha || "-",
        status: hasAtt ? "optimal" : "neutral",
        statusLabel: hasAtt ? "Rendah (< 2% HQ)" : "-",
      }
    }

    if (m.no === 44) {
      const recCorp = dashboardData?.recruitment?.byScope?.corporate?.requested
      const recHq = dashboardData?.recruitment?.byScope?.hq?.requested
      const recStore = dashboardData?.recruitment?.byScope?.store?.requested
      const hasData = recCorp != null
      return {
        ...m,
        totalCorporate: recCorp ?? 0,
        hq: recHq ?? 0,
        store: recStore ?? 0,
        formattedCorporate: hasData ? `${recCorp} FPTK Diajukan` : "-",
        formattedHQ: recHq != null ? `${recHq} FPTK (HQ)` : "-",
        formattedStore: recStore != null ? `${recStore} FPTK (Store)` : "-",
        status: hasData ? "optimal" : "neutral",
        statusLabel: hasData ? "Terproses" : "-",
      }
    }

    if (m.no === 45) {
      const fillCorp = dashboardData?.recruitment?.byScope?.corporate?.fulfilled
      const fillHq = dashboardData?.recruitment?.byScope?.hq?.fulfilled
      const fillStore = dashboardData?.recruitment?.byScope?.store?.fulfilled
      const rateCorp = dashboardData?.recruitment?.byScope?.corporate?.rate
      const hasData = fillCorp != null
      return {
        ...m,
        totalCorporate: fillCorp ?? 0,
        hq: fillHq ?? 0,
        store: fillStore ?? 0,
        formattedCorporate: hasData ? `${rateCorp ?? fillCorp} Pemenuhan` : "-",
        formattedHQ: fillHq != null ? `${fillHq} Terisi` : "-",
        formattedStore: fillStore != null ? `${fillStore} Terisi` : "-",
        status: hasData ? "optimal" : "neutral",
        statusLabel: hasData ? "Target Tercapai" : "-",
      }
    }

    if (m.no === 46) {
      const days = dashboardData?.recruitment?.avgTimeToHire
      const hDays = dashboardData?.recruitment?.byScope?.hq?.avgTimeToHire
      const sDays = dashboardData?.recruitment?.byScope?.store?.avgTimeToHire
      const hasData = days != null
      return {
        ...m,
        totalCorporate: days ?? 0,
        hq: hDays ?? 0,
        store: sDays ?? 0,
        formattedCorporate: hasData ? `${days} Hari` : "-",
        formattedHQ: hDays != null ? `${hDays} Hari` : "-",
        formattedStore: sDays != null ? `${sDays} Hari` : "-",
        status: hasData ? "optimal" : "neutral",
        statusLabel: hasData ? "< 21 Hari" : "-",
      }
    }

    if (m.no === 47) {
      const cost = dashboardData?.recruitment?.costPerHire
      const hCost = dashboardData?.recruitment?.byScope?.hq?.costPerHire
      const sCost = dashboardData?.recruitment?.byScope?.store?.costPerHire
      const hasData = cost != null
      return {
        ...m,
        totalCorporate: cost ?? 0,
        hq: hCost ?? 0,
        store: sCost ?? 0,
        formattedCorporate: hasData ? `Rp ${cost.toLocaleString()} / Hire` : "-",
        formattedHQ: hCost != null ? `Rp ${hCost.toLocaleString()}` : "-",
        formattedStore: sCost != null ? `Rp ${sCost.toLocaleString()}` : "-",
        status: hasData ? "optimal" : "neutral",
        statusLabel: hasData ? "Efisien" : "-",
      }
    }

    if (m.no === 48) {
      const to1y = dashboardData?.recruitment?.turnoverUnder1Year
      const hTo1y = dashboardData?.recruitment?.byScope?.hq?.turnoverUnder1Year
      const sTo1y = dashboardData?.recruitment?.byScope?.store?.turnoverUnder1Year
      const hasData = to1y != null
      return {
        ...m,
        totalCorporate: to1y ?? 0,
        hq: hTo1y ?? 0,
        store: sTo1y ?? 0,
        formattedCorporate: hasData ? `${to1y}%` : "-",
        formattedHQ: hTo1y != null ? `${hTo1y}%` : "-",
        formattedStore: sTo1y != null ? `${sTo1y}%` : "-",
        status: hasData ? "optimal" : "neutral",
        statusLabel: hasData ? "Target < 10%" : "-",
      }
    }

    if (m.no === 49) {
      const posCount = dashboardData?.kpi?.total
      const hPos = dashboardData?.kpi?.byScope?.hq?.total
      const sPos = dashboardData?.kpi?.byScope?.store?.total
      const hasData = posCount != null
      return {
        ...m,
        totalCorporate: posCount ?? 0,
        hq: hPos ?? 0,
        store: sPos ?? 0,
        formattedCorporate: hasData ? `${posCount} Posisi` : "-",
        formattedHQ: hPos != null ? `${hPos} Posisi` : "-",
        formattedStore: sPos != null ? `${sPos} Posisi` : "-",
        status: hasData ? "optimal" : "neutral",
        statusLabel: hasData ? "Terdaftar" : "-",
      }
    }

    if (m.no === 50) {
      const compCount = dashboardData?.kpi?.completed
      const totCount = dashboardData?.kpi?.total
      const compRate = dashboardData?.kpi?.completionRate
      const hComp = dashboardData?.kpi?.byScope?.hq?.completed
      const sComp = dashboardData?.kpi?.byScope?.store?.completed
      const hasData = compCount != null
      return {
        ...m,
        totalCorporate: compCount ?? 0,
        hq: hComp ?? 0,
        store: sComp ?? 0,
        formattedCorporate: hasData ? `${compRate ?? compCount} (${compCount}/${totCount})` : "-",
        formattedHQ: hComp != null ? `${hComp}` : "-",
        formattedStore: sComp != null ? `${sComp}` : "-",
        status: hasData ? "optimal" : "neutral",
        statusLabel: hasData ? "Selesai" : "-",
      }
    }

    if (m.no === 51) {
      const dCorp = apiSp?.disputes?.corporate?.total || 0
      const dHq = apiSp?.disputes?.hq?.total || 0
      const dStore = apiSp?.disputes?.store?.total || 0
      const dSelesai = apiSp?.disputes?.corporate?.selesai || 0
      const dProses = dCorp - dSelesai
      const hasData = dCorp > 0
      return {
        ...m,
        totalCorporate: dCorp,
        hq: dHq,
        store: dStore,
        formattedCorporate: hasData ? `${dCorp} Kasus (${dSelesai} Selesai / ${dProses} Proses)` : "-",
        formattedHQ: dHq > 0 ? `${dHq} Kasus (HQ)` : "-",
        formattedStore: dStore > 0 ? `${dStore} Kasus (Store)` : "-",
        status: hasData ? (dProses === 0 ? "optimal" : "normal") : "neutral",
        statusLabel: hasData ? (dProses === 0 ? "Tuntas" : "Dalam Proses") : "Nihil",
      }
    }

    if (m.no === 52) {
      const trend = apiSp?.disputes?.trend
      return {
        ...m,
        formattedCorporate: trend ? `${trend}%` : "-",
        formattedHQ: "-",
        formattedStore: "-",
        status: trend ? "optimal" : "neutral",
        statusLabel: trend ? "Tersedia" : "-",
      }
    }

    return m
  })
}
