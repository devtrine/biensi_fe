import axios from "axios"
import { api } from "../lib/api/client"
import {
  inspectDemographyMutations,
  type DemographyMutationItem,
  type DemographyMutationOccurrence,
  type DemographyMutationSummary,
} from "../lib/demographyParser"
import type { ApiResponse } from "../types/api"

export { inspectDemographyMutations }
export type { DemographyMutationItem, DemographyMutationOccurrence, DemographyMutationSummary }

export type ImportPeriodMode = "STRICT_SINGLE" | "MULTI_CONFIRM" | "MULTI_DIRECT"

export interface ImportModuleOption {
  key: string
  backendModuleCode: string
  validateModuleKey: string
  periodMode: ImportPeriodMode
  label: string
  description: string
  endpoint: string
  category: string
  iconName: string
}

export const IMPORT_MODULES: ImportModuleOption[] = [
  {
    key: "demografi_ho",
    backendModuleCode: "DEMOGRAFI_HO",
    validateModuleKey: "employees",
    periodMode: "STRICT_SINGLE",
    label: "Demografi Karyawan HO",
    description: "Impor demografi karyawan Head Office (wajib 1 bulan & 1 sheet per file Excel/CSV).",
    endpoint: "/employees/import",
    category: "Karyawan",
    iconName: "Users",
  },
  {
    key: "demografi_store",
    backendModuleCode: "DEMOGRAFI_STORE",
    validateModuleKey: "employees",
    periodMode: "STRICT_SINGLE",
    label: "Demografi Karyawan Toko",
    description: "Impor demografi karyawan Store/Ritel (wajib 1 bulan & 1 sheet; NIK yang muncul lebih dari 1 kali otomatis digabung menjadi 1 headcount aktif).",
    endpoint: "/employees/import",
    category: "Karyawan",
    iconName: "Users",
  },
  {
    key: "movement",
    backendModuleCode: "MOVEMENT",
    validateModuleKey: "movement",
    periodMode: "MULTI_CONFIRM",
    label: "Turnover & Pergerakan Karyawan",
    description: "Impor catatan turnover voluntary & non-voluntary (kolom Bulan & Tahun wajib sesuai dengan Tanggal Resign/Habis Kontrak).",
    endpoint: "/movement/bulk-upload",
    category: "Turnover",
    iconName: "TrendingDown",
  },
  {
    key: "compliance",
    backendModuleCode: "COMPLIANCE",
    validateModuleKey: "compliance",
    periodMode: "MULTI_CONFIRM",
    label: "Perijinan Ketenagakerjaan (WLKP, PP & K3)",
    description: "Impor matriks perijinan ketenagakerjaan (WLKP, PP, K3): entitas, nama toko, dokumen/perizinan, masa berlaku, PIC, dan status.",
    endpoint: "/compilance/import",
    category: "Kepatuhan",
    iconName: "Building2",
  },
  {
    key: "sp",
    backendModuleCode: "SP",
    validateModuleKey: "sp",
    periodMode: "MULTI_CONFIRM",
    label: "Surat Peringatan Disiplin (SP)",
    description: "Impor rekap & detail Surat Peringatan (Jumlah SP Aktif & Jumlah SP Non Aktif) untuk HO & Store.",
    endpoint: "/disciplinary/import-sp",
    category: "Disiplin",
    iconName: "AlertTriangle",
  },
  {
    key: "fraud",
    backendModuleCode: "FRAUD",
    validateModuleKey: "fraud",
    periodMode: "MULTI_CONFIRM",
    label: "Kasus Fraud & Selisih Opname",
    description: "Impor temuan audit selisih stock opname (BAKB) dan investigasi kecurangan transaksi.",
    endpoint: "/disciplinary/import-fraud",
    category: "Disiplin",
    iconName: "ShieldAlert",
  },
  {
    key: "bipartit",
    backendModuleCode: "BIPARTIT",
    validateModuleKey: "bipartit",
    periodMode: "MULTI_CONFIRM",
    label: "Hubungan Industrial (Bipartit & Mediasi)",
    description: "Impor catatan perselisihan hubungan industrial, proses mediasi Disnaker, dan status penyelesaian.",
    endpoint: "/disciplinary/import-bipartit",
    category: "Hubungan Industrial",
    iconName: "Scale",
  },
  {
    key: "attendance",
    backendModuleCode: "ATTENDANCE",
    validateModuleKey: "attendance",
    periodMode: "MULTI_CONFIRM",
    label: "Data Absensi & Kehadiran Bulanan",
    description: "Impor rekapitulasi kehadiran, sakit, izin, cuti tahunan, dan mangkir per bulan untuk HQ dan Toko.",
    endpoint: "/reporting-monthly/bulk-attendance",
    category: "Kehadiran",
    iconName: "CalendarCheck",
  },
  {
    key: "sales",
    backendModuleCode: "SALES",
    validateModuleKey: "sales",
    periodMode: "MULTI_CONFIRM",
    label: "Target & Realisasi Penjualan (Sales)",
    description: "Impor kuantiti dan omset penjualan bersih aktual per gerai toko ritel bulanan.",
    endpoint: "/reporting-monthly/bulk-sales",
    category: "Produktivitas",
    iconName: "DollarSign",
  },
  {
    key: "production",
    backendModuleCode: "PRODUCTION",
    validateModuleKey: "production",
    periodMode: "MULTI_DIRECT",
    label: "Realisasi Jumlah Produksi",
    description: "Impor realisasi jumlah produksi bulanan (mendukung input multi-bulan & lintas tahun dalam satu sheet untuk rasio Supply Chain).",
    endpoint: "/production/import",
    category: "Produktivitas",
    iconName: "Factory",
  },
]

export interface DetectedPeriodItem {
  key: string
  year: number
  month: number
  label: string
  count: number
  sampleRows?: string[]
}

export interface PeriodPolicyInfo {
  allowed: boolean
  httpStatus: number
  requiresConfirmation: boolean
  confirmStep?: number
  totalConfirmSteps?: number
  isMultiMonth?: boolean
  code?: string
  message?: string
  primaryPeriod?: DetectedPeriodItem | null
  periods: DetectedPeriodItem[]
}

export interface ImportMonthStatus {
  year: number
  month: number
  monthName: string
  periodId: string | null
  status: "SUDAH_DIINPUT" | "BELUM_DIINPUT"
  isInputted: boolean
  fileName: string | null
  files?: string[]
  totalRecords: number
  lastBatchId: string | null
  uploadedAt: string | null
}

export interface ReimportWarningInfo {
  isDuplicateFile: boolean
  isDbDuplicate: boolean
  canReimport: boolean
  fileName: string
  matchedPeriods: Array<{
    key: string
    year: number
    month: number
    label: string
    fileName: string
    uploadedAt: string | null
    totalRecords: number
  }>
  message: string
}

export interface ImportYearlyStatusResponse {
  module: string
  year: number
  summary: {
    inputtedMonths: number
    uninputtedMonths: number
  }
  months: ImportMonthStatus[]
}

export interface ImportValidationReport {
  success: boolean
  dryRun: boolean
  canProceed: boolean
  resolvedEndpoint?: string
  periodPolicy?: PeriodPolicyInfo | null
  reimportWarning?: ReimportWarningInfo | null
  mutationSummary?: DemographyMutationSummary | null
  summary: {
    module: string
    fileName: string
    sheets: string[]
    detectedPeriods: string[]
    totalRows: number
    validRows: number
    errorCount: number
    fileDuplicateCount: number
    dbDuplicateCount: number
  }
  issues: {
    headerErrors: string[]
    rowErrors: string[]
    fileDuplicates: string[]
    dbDuplicates: string[]
  }
  errors?: string[]
  message: string
}

export interface ImportResultItem {
  moduleKey: string
  moduleLabel: string
  endpoint: string
  success: boolean
  message: string
  fileName?: string
  periods?: DetectedPeriodItem[]
  requiresConfirmation?: boolean
  requiresReimportConfirmation?: boolean
  reimportWarning?: ReimportWarningInfo | null
  confirmStep?: number
  totalConfirmSteps?: number
  errors?: string[]
}

export interface ImportResponseSummary {
  success: boolean
  message: string
  fileName?: string
  periods?: DetectedPeriodItem[]
  requiresConfirmation?: boolean
  requiresReimportConfirmation?: boolean
  reimportWarning?: ReimportWarningInfo | null
  confirmStep?: number
  totalConfirmSteps?: number
  results: ImportResultItem[]
  errors?: string[]
}

type UploadRawResponse = Record<string, unknown> & {
  success?: boolean
  message?: string
  code?: string
  fileName?: string
  periods?: DetectedPeriodItem[]
  requiresConfirmation?: boolean
  requiresReimportConfirmation?: boolean
  reimportWarning?: ReimportWarningInfo | null
  confirmStep?: number
  totalConfirmSteps?: number
  data?: {
    fileName?: string
    periods?: DetectedPeriodItem[]
    period?: DetectedPeriodItem
  }
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" ? (val as Record<string, unknown>) : null
}

function extractErrorList(payload: unknown): string[] {
  const rec = asRecord(payload)
  if (!rec) return []
  const issuesRec = asRecord(rec.issues)
  const dataRec = asRecord(rec.data)

  const rawErrors =
    rec.errors ??
    rec.errorList ??
    rec.rowErrors ??
    issuesRec?.rowErrors ??
    dataRec?.errors ??
    dataRec?.errorList

  if (!Array.isArray(rawErrors)) return []
  return rawErrors
    .map((item) => {
      if (typeof item === "string") return item.trim()
      const itemRec = asRecord(item)
      if (itemRec) {
        if (typeof itemRec.message === "string") return itemRec.message
        if (typeof itemRec.error === "string") return itemRec.error
        return JSON.stringify(itemRec)
      }
      return String(item ?? "").trim()
    })
    .filter(Boolean)
}

function getAxiosErrorDetails(err: unknown): {
  status?: number
  data?: unknown
  message?: string
} {
  if (axios.isAxiosError(err)) {
    const respData = asRecord(err.response?.data)
    const msg =
      typeof respData?.message === "string"
        ? respData.message
        : err.message
    return {
      status: err.response?.status,
      data: err.response?.data,
      message: msg,
    }
  }
  if (err instanceof Error) {
    return { message: err.message }
  }
  return {}
}

function hasFailureCount(message?: string): boolean {
  return /Gagal:\s*[1-9]\d*/i.test(message || "")
}

async function postDryRun(
  moduleKey: string,
  commitEndpoint: string,
  file: File
): Promise<ImportValidationReport> {
  const formData = new FormData()
  formData.append("file", file)
  try {
    const { data } = await api.post<ImportValidationReport>(
      `/import/validate/${moduleKey}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )
    if (!data || !data.dryRun || !data.summary || !data.issues) {
      throw new Error(
        "Respons validasi dari backend tidak sesuai. Pastikan server backend sudah di-restart dengan versi terbaru."
      )
    }
    return { ...data, resolvedEndpoint: commitEndpoint }
  } catch (err: unknown) {
    const { status } = getAxiosErrorDetails(err)
    if (status === 404) {
      throw new Error(
        "Endpoint validasi (/import/validate) belum aktif di backend. Silakan restart server backend terlebih dahulu.",
        { cause: err }
      )
    }
    throw err
  }
}

export async function validateImportFile(
  targetKey: string,
  file: File
): Promise<ImportValidationReport> {
  const mod = IMPORT_MODULES.find((m) => m.key === targetKey)
  if (!mod || mod.endpoint === "all") {
    throw new Error(`Modul target "${targetKey}" tidak valid.`)
  }

  if (mod.validateModuleKey === "sp") {
    const detailReport = await postDryRun("sp", "/disciplinary/import-sp", file)
    if (detailReport.summary.totalRows > 0 || detailReport.canProceed) {
      return detailReport
    }
    try {
      const rekapReport = await postDryRun("sp-rekap", "/disciplinary/sp-rekap/import", file)
      if (rekapReport.summary.totalRows > 0) {
        return rekapReport
      }
    } catch {
      // Fallback to primary detailReport when SP rekap dry-run is unavailable
    }
    return detailReport
  }

  return await postDryRun(mod.validateModuleKey, mod.endpoint, file)
}

export async function uploadToEndpoint(
  endpoint: string,
  file: File,
  confirmStep: number = 0,
  allowReimport: boolean = false,
  selectedRowOverrides?: Record<string, number>
): Promise<{
  success: boolean
  message: string
  fileName?: string
  periods?: DetectedPeriodItem[]
  requiresConfirmation?: boolean
  requiresReimportConfirmation?: boolean
  reimportWarning?: ReimportWarningInfo | null
  confirmStep?: number
  totalConfirmSteps?: number
  errors?: string[]
}> {
  const formData = new FormData()
  formData.append("file", file)
  if (confirmStep > 0) {
    formData.append("confirmStep", String(confirmStep))
  }
  if (allowReimport) {
    formData.append("allowReimport", "true")
  }
  if (selectedRowOverrides && Object.keys(selectedRowOverrides).length > 0) {
    formData.append("selectedRowOverrides", JSON.stringify(selectedRowOverrides))
  }

  const queryParts: string[] = []
  if (confirmStep > 0) queryParts.push(`confirmStep=${confirmStep}`)
  if (allowReimport) queryParts.push("allowReimport=true")
  const targetUrl =
    queryParts.length > 0
      ? `${endpoint}${endpoint.includes("?") ? "&" : "?"}${queryParts.join("&")}`
      : endpoint

  const { data } = await api.post<UploadRawResponse>(targetUrl, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })

  const errorsList = extractErrorList(data)
  const rawPeriods: DetectedPeriodItem[] | undefined =
    data?.data?.periods ||
    data?.periods ||
    (data?.data?.period ? [data.data.period] : undefined)

  const requiresReimportConfirmation = Boolean(
    data?.requiresReimportConfirmation || data?.code === "DUPLICATE_FILE_REIMPORT_CONFIRM"
  )

  return {
    success: data?.success ?? true,
    message: data?.message || "File berhasil diproses oleh backend.",
    fileName: data?.data?.fileName || data?.fileName || file.name,
    periods: rawPeriods,
    requiresConfirmation: Boolean(data?.requiresConfirmation),
    requiresReimportConfirmation,
    reimportWarning: data?.reimportWarning ?? null,
    confirmStep: data?.confirmStep,
    totalConfirmSteps: data?.totalConfirmSteps,
    errors: errorsList.length > 0 ? errorsList : undefined,
  }
}

async function uploadSpCombined(
  file: File,
  confirmStep: number = 0,
  allowReimport: boolean = false
): Promise<{
  success: boolean
  message: string
  fileName?: string
  periods?: DetectedPeriodItem[]
  requiresConfirmation?: boolean
  requiresReimportConfirmation?: boolean
  reimportWarning?: ReimportWarningInfo | null
  confirmStep?: number
  totalConfirmSteps?: number
  errors?: string[]
}> {
  const messages: string[] = []
  const errors: string[] = []
  let anySuccess = false
  let anyResponded = false
  let resolvedFileName: string | undefined
  let resolvedPeriods: DetectedPeriodItem[] | undefined
  let needsConfirm = false
  let needsReimportConfirm = false
  let resolvedReimportWarning: ReimportWarningInfo | null = null
  let nextConfirmStep: number | undefined
  let totalConfirmSteps: number | undefined

  const spEndpoints = [
    { endpoint: "/disciplinary/import-sp", label: "Detail SP" },
    { endpoint: "/disciplinary/sp-rekap/import", label: "Rekap SP Toko" },
  ]

  for (const item of spEndpoints) {
    try {
      const res = await uploadToEndpoint(item.endpoint, file, confirmStep, allowReimport)
      anyResponded = true
      if (!resolvedFileName && res.fileName) resolvedFileName = res.fileName
      if (!resolvedPeriods && res.periods) resolvedPeriods = res.periods
      if (res.requiresConfirmation) {
        needsConfirm = true
        nextConfirmStep = res.confirmStep
        totalConfirmSteps = res.totalConfirmSteps
      }
      if (res.requiresReimportConfirmation) {
        needsReimportConfirm = true
        if (!resolvedReimportWarning && res.reimportWarning) {
          resolvedReimportWarning = res.reimportWarning
        }
        if (res.message && !messages.includes(res.message)) {
          messages.push(res.message)
        }
      }

      if (res.success !== false) {
        anySuccess = true
        messages.push(res.message)
      } else if (!res.requiresReimportConfirmation && !res.errors?.length && res.message) {
        errors.push(`[${item.label}] ${res.message}`)
      }

      if (res.errors && res.errors.length > 0) {
        errors.push(...res.errors)
      }
    } catch (err: unknown) {
      const { data: respData, message } = getAxiosErrorDetails(err)
      const respErrors = extractErrorList(respData)
      if (respErrors.length > 0) {
        errors.push(...respErrors.map((e) => `[${item.label}] ${e}`))
      } else {
        errors.push(`[${item.label}] ${message || "Gagal memproses"}`)
      }
    }
  }

  if (!anyResponded) {
    throw new Error(errors[0] || "Gagal memproses berkas Surat Peringatan (SP).")
  }

  return {
    success: anySuccess,
    message: messages.join(" • ") || errors[0] || "Gagal memproses berkas Surat Peringatan (SP).",
    fileName: resolvedFileName || file.name,
    periods: resolvedPeriods,
    requiresConfirmation: needsConfirm || undefined,
    requiresReimportConfirmation: needsReimportConfirm || undefined,
    reimportWarning: resolvedReimportWarning,
    confirmStep: nextConfirmStep,
    totalConfirmSteps,
    errors: errors.length > 0 ? errors : undefined,
  }
}

export async function importAllModules(
  file: File,
  onProgress?: (currentModule: string, index: number, total: number) => void
): Promise<ImportResponseSummary> {
  const targetModules = IMPORT_MODULES.filter((m) => m.key !== "auto")
  const results: ImportResultItem[] = []
  let anySuccess = false
  const allErrors: string[] = []

  for (let i = 0; i < targetModules.length; i++) {
    const mod = targetModules[i]
    if (onProgress) {
      onProgress(mod.label, i + 1, targetModules.length)
    }

    try {
      const res =
        mod.key === "sp"
          ? await uploadSpCombined(file)
          : await uploadToEndpoint(mod.endpoint, file)
      const isOk = res.success !== false
      if (isOk) anySuccess = true

      const modErrors =
        res.errors && res.errors.length > 0
          ? res.errors
          : !isOk || hasFailureCount(res.message)
            ? [res.message]
            : undefined

      results.push({
        moduleKey: mod.key,
        moduleLabel: mod.label,
        endpoint: mod.endpoint,
        success: isOk,
        message: res.message,
        errors: modErrors,
      })

      if (modErrors && modErrors.length > 0) {
        allErrors.push(...modErrors.map((e) => `[${mod.label}] ${e}`))
      }
    } catch (err: unknown) {
      const { data: respData, message } = getAxiosErrorDetails(err)
      const respErrors = extractErrorList(respData)
      const errMsg = message || "Gagal memproses modul ini"
      const modErrors = respErrors.length > 0 ? respErrors : [errMsg]

      results.push({
        moduleKey: mod.key,
        moduleLabel: mod.label,
        endpoint: mod.endpoint,
        success: false,
        message: errMsg,
        errors: modErrors,
      })
      allErrors.push(...modErrors.map((e) => `[${mod.label}] ${e}`))
    }
  }

  const successCount = results.filter((r) => r.success).length
  return {
    success: anySuccess,
    message: anySuccess
      ? `Sinkronisasi selesai. ${successCount} dari ${targetModules.length} modul berhasil diproses.`
      : "Seluruh modul gagal diproses. Periksa format berkas Excel Anda.",
    results,
    errors: allErrors,
  }
}

export async function executeImport(
  targetKey: string,
  file: File,
  onProgress?: (currentModule: string, index: number, total: number) => void,
  resolvedEndpoint?: string,
  confirmStep: number = 0,
  allowReimport: boolean = false,
  selectedRowOverrides?: Record<string, number>
): Promise<ImportResponseSummary> {
  if (targetKey === "auto") {
    return await importAllModules(file, onProgress)
  }

  const mod = IMPORT_MODULES.find((m) => m.key === targetKey)
  if (!mod || mod.endpoint === "all") {
    throw new Error(`Modul target "${targetKey}" tidak valid.`)
  }

  if (onProgress) {
    onProgress(mod.label, 1, 1)
  }

  const targetEndpoint = resolvedEndpoint || mod.endpoint

  try {
    const res =
      mod.key === "sp" && !resolvedEndpoint
        ? await uploadSpCombined(file, confirmStep, allowReimport)
        : await uploadToEndpoint(
            targetEndpoint,
            file,
            confirmStep,
            allowReimport,
            selectedRowOverrides
          )

    const isOk = res.success !== false
    const needsReimportConfirm = Boolean(res.requiresReimportConfirmation)
    const modErrors =
      res.errors && res.errors.length > 0
        ? res.errors
        : !needsReimportConfirm && (!isOk || hasFailureCount(res.message))
          ? [res.message]
          : undefined

    return {
      success: isOk,
      message: res.message,
      fileName: res.fileName || file.name,
      periods: res.periods,
      requiresConfirmation: res.requiresConfirmation,
      requiresReimportConfirmation: needsReimportConfirm || undefined,
      reimportWarning: res.reimportWarning ?? null,
      confirmStep: res.confirmStep,
      totalConfirmSteps: res.totalConfirmSteps,
      results: [
        {
          moduleKey: mod.key,
          moduleLabel: mod.label,
          endpoint: targetEndpoint,
          success: isOk,
          message: res.message,
          fileName: res.fileName || file.name,
          periods: res.periods,
          requiresConfirmation: res.requiresConfirmation,
          requiresReimportConfirmation: needsReimportConfirm || undefined,
          reimportWarning: res.reimportWarning ?? null,
          confirmStep: res.confirmStep,
          totalConfirmSteps: res.totalConfirmSteps,
          errors: modErrors,
        },
      ],
      errors: modErrors,
    }
  } catch (err: unknown) {
    const { data: respData, message } = getAxiosErrorDetails(err)
    const respErrors = extractErrorList(respData)
    if (respErrors.length > 0) {
      const errMsg = message || "Gagal memproses modul ini"
      return {
        success: false,
        message: errMsg,
        results: [
          {
            moduleKey: mod.key,
            moduleLabel: mod.label,
            endpoint: targetEndpoint,
            success: false,
            message: errMsg,
            errors: respErrors,
          },
        ],
        errors: respErrors,
      }
    }
    throw err
  }
}

export async function getImportYearlyStatus(
  moduleCode: string,
  year: number
): Promise<ImportYearlyStatusResponse> {
  const { data } = await api.get<ApiResponse<ImportYearlyStatusResponse>>(
    `/import/status?module=${encodeURIComponent(moduleCode)}&year=${year}`
  )
  return data.data
}
