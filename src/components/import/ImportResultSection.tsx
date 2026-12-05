import React from "react"
import {
  AlertTriangle,
  ArrowLeft,
  CheckCheck,
  CheckCircle2,
  Copy,
  HelpCircle,
  RotateCcw,
  XCircle,
} from "lucide-react"
import { formatPeriodKeyLabel } from "../../lib/months"
import type {
  DemographyMutationSummary,
  ImportResponseSummary,
} from "../../services/import.service"

interface ImportResultSectionProps {
  isSuccess: boolean
  isError: boolean
  isCommitReimportConfirm: boolean
  importResult?: ImportResponseSummary
  selectedFile: File | null
  detectedPeriods: string[]
  effectiveMutationSummary: DemographyMutationSummary | null
  allFailures: string[]
  hasAnyFailure: boolean
  allFailedCompletely: boolean
  isCopied: boolean
  errorMessage: string | null
  isZeroSuccessMessage: (msg?: string) => boolean
  onCopy: (lines: string[]) => void
  onReset: () => void
  onGoDashboard: () => void
}

export const ImportResultSection: React.FC<ImportResultSectionProps> = ({
  isSuccess,
  isError,
  isCommitReimportConfirm,
  importResult,
  selectedFile,
  detectedPeriods,
  effectiveMutationSummary,
  allFailures,
  hasAnyFailure,
  allFailedCompletely,
  isCopied,
  errorMessage,
  isZeroSuccessMessage,
  onCopy,
  onReset,
  onGoDashboard,
}) => {
  const periodLabels = importResult?.periods?.length
    ? importResult.periods.map((p) => p.label)
    : detectedPeriods.map(formatPeriodKeyLabel)

  return (
    <>
      {/* Tahap 3: Hasil Impor (TIDAK Auto-Redirect ke Dashboard) */}
      {isSuccess && importResult && !isCommitReimportConfirm && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-2xs space-y-6">
          <div className="text-center space-y-2">
            <div
              className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center shadow-xs border ${
                allFailedCompletely
                  ? "bg-red-50/60 text-red-600/80 border-red-200/70"
                  : hasAnyFailure
                    ? "bg-amber-50/60 text-amber-600/80 border-amber-200/70"
                    : "bg-emerald-50/60 text-emerald-600/80 border-emerald-200/70"
              }`}
            >
              {allFailedCompletely ? (
                <XCircle className="w-8 h-8" />
              ) : hasAnyFailure ? (
                <AlertTriangle className="w-8 h-8" />
              ) : (
                <CheckCircle2 className="w-8 h-8" />
              )}
            </div>
            <h2 className="text-xl font-black text-slate-900 font-heading">
              {allFailedCompletely
                ? "Impor Gagal Diproses"
                : hasAnyFailure
                  ? "Impor Selesai dengan Sebagian Gagal"
                  : "Impor 100% Berhasil Disimpan!"}
            </h2>
            <p className="text-xs text-slate-600 max-w-xl mx-auto">{importResult.message}</p>
            {effectiveMutationSummary &&
              (effectiveMutationSummary.duplicateEmployeeCount ??
                effectiveMutationSummary.mutatedEmployeeCount) > 0 &&
              !allFailedCompletely && (
                <p className="text-[11px] text-sky-700 bg-sky-50/70 border border-sky-200/80 rounded-lg px-3 py-1.5 max-w-xl mx-auto">
                  Termasuk{" "}
                  <strong>
                    {effectiveMutationSummary.duplicateEmployeeCount ??
                      effectiveMutationSummary.mutatedEmployeeCount}{" "}
                    NIK duplikat/mutasi
                  </strong>{" "}
                  yang digabung otomatis → tercatat sebagai{" "}
                  <strong>{effectiveMutationSummary.uniqueHeadcount} karyawan unik aktif</strong>{" "}
                  di Dashboard (tanpa data ganda).
                </p>
              )}
            {(importResult.fileName || selectedFile) && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs font-mono">
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-800">
                  File: {importResult.fileName || selectedFile?.name}
                </span>
                {periodLabels.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                    Periode: {periodLabels.join(", ")}
                  </span>
                )}
              </div>
            )}
          </div>

          {importResult.results && importResult.results.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Rincian Status:
              </span>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs overflow-hidden">
                {importResult.results.map((res, idx) => {
                  const modHasError = Boolean(
                    !res.success ||
                      (res.errors && res.errors.length > 0) ||
                      /Gagal:\s*[1-9]\d*/i.test(res.message || "")
                  )
                  const modIsTotalFail = Boolean(
                    !res.success || (modHasError && isZeroSuccessMessage(res.message))
                  )

                  return (
                    <div
                      key={idx}
                      className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white ${
                        modIsTotalFail
                          ? "border-l-4 border-l-red-400/70"
                          : modHasError
                            ? "border-l-4 border-l-amber-400/70"
                            : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {modIsTotalFail ? (
                          <XCircle className="w-4 h-4 text-red-600/80 shrink-0" />
                        ) : modHasError ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600/80 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600/80 shrink-0" />
                        )}
                        <div>
                          <span className="font-bold text-slate-900">{res.moduleLabel}</span>
                          <p className="text-[11px] text-slate-500 mt-0.5">{res.message}</p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold font-mono self-start sm:self-center border ${
                          modIsTotalFail
                            ? "bg-red-50/70 text-red-700/85 border-red-200/70"
                            : modHasError
                              ? "bg-amber-50/70 text-amber-800/85 border-amber-200/70"
                              : "bg-emerald-50/70 text-emerald-700/85 border-emerald-200/70"
                        }`}
                      >
                        {modIsTotalFail
                          ? `GAGAL${res.errors?.length ? ` (${res.errors.length} GAGAL)` : ""}`
                          : modHasError
                            ? `CATATAN (${res.errors?.length || 1})`
                            : "BERHASIL"}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {allFailures.length > 0 && (
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-amber-400/75 bg-white overflow-hidden">
              <div className="p-3 sm:px-4 flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600/80 shrink-0" />
                  <span className="text-xs font-bold text-slate-900">
                    Rincian Catatan ({allFailures.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onCopy(allFailures)}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border bg-white text-slate-700 border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {isCopied ? (
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{isCopied ? "Tersalin!" : "Salin"}</span>
                </button>
              </div>
              <div className="p-3 sm:px-4 space-y-2 bg-slate-50/40">
                <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                  {allFailures.map((err, idx) => (
                    <div
                      key={idx}
                      className="text-xs font-mono text-slate-800 flex items-start gap-2 bg-white p-2 rounded-lg border border-slate-200/70"
                    >
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="break-words leading-relaxed">{err}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-600 pt-1.5 border-t border-slate-200">
                  {allFailedCompletely
                    ? "Seluruh baris gagal diproses. Periksa pesan error di atas sebelum mengunggah ulang."
                    : "Baris data lain yang valid telah berhasil disimpan ke database. Anda hanya perlu memperbaiki baris yang tercatat di atas jika ingin melakukan impor ulang."}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onReset}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Kembali — Impor Berkas Lain</span>
            </button>
            <button
              type="button"
              onClick={onGoDashboard}
              className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Selesai — Ke Dashboard</span>
            </button>
          </div>
        </div>
      )}

      {/* Error saat Commit */}
      {isError && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 border-l-4 border-l-red-400/75 shadow-2xs space-y-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50/60 text-red-600/80 border border-red-200/70 mx-auto flex items-center justify-center shadow-xs">
            <XCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 font-heading">
              Gagal Memproses Impor
            </h2>
            <p className="text-xs text-slate-600 max-w-xl mx-auto font-medium">
              {errorMessage || "Terjadi kesalahan saat memproses berkas Excel di backend."}
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs space-y-2 max-w-xl mx-auto">
            <span className="font-bold text-slate-800 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-slate-500" />
              Kemungkinan Penyebab:
            </span>
            <ul className="list-disc list-inside text-slate-600 text-[11px] space-y-1 pl-1">
              <li>
                Terdapat typo, kolom wajib kosong, ketidaksesuaian kolom Bulan/Tahun dengan Tanggal Resign, atau duplikat baru di database saat konfirmasi.
              </li>
              <li>Format lembar kerja tidak sesuai dengan templat modul terpilih.</li>
              <li>Sesi login telah berakhir.</li>
            </ul>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onReset}
              className="px-5 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Kembali &amp; Pilih Ulang Berkas</span>
            </button>
            <button
              type="button"
              onClick={onGoDashboard}
              className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ke Dashboard</span>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
