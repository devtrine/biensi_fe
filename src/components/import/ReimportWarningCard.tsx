import React from "react"
import { AlertTriangle, ArrowLeft, ArrowRight } from "lucide-react"
import { formatPeriodKeyLabel } from "../../lib/months"
import type { ReimportWarningInfo } from "../../services/import.service"

interface ReimportWarningCardProps {
  variant: "precheck" | "commit"
  moduleLabel?: string
  fileName?: string
  message: string
  matchedPeriods?: ReimportWarningInfo["matchedPeriods"]
  fallbackPeriodKeys?: string[]
  confirmDisabled: boolean
  onCancel: () => void
  onConfirm: () => void
}

export const ReimportWarningCard: React.FC<ReimportWarningCardProps> = ({
  variant,
  moduleLabel,
  fileName,
  message,
  matchedPeriods = [],
  fallbackPeriodKeys = [],
  confirmDisabled,
  onCancel,
  onConfirm,
}) => {
  const isCommit = variant === "commit"

  return (
    <div
      className={
        isCommit
          ? "bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 border-l-4 border-l-amber-400/80 shadow-2xs space-y-5"
          : "p-5 rounded-xl border border-slate-200 border-l-4 border-l-amber-400/80 bg-white space-y-4"
      }
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-50/70 text-amber-700/80 border border-amber-200/60 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-2 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50/80 text-amber-800/90 border border-amber-200/80">
              Peringatan Duplikat File
            </span>
            {isCommit && moduleLabel && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                {moduleLabel}
              </span>
            )}
            {fileName && (
              <span className="text-xs font-mono text-slate-600">
                File: <strong className="text-slate-900">{fileName}</strong>
              </span>
            )}
          </div>
          <h3 className="text-sm font-black text-slate-900">
            File Ini Sudah Pernah Dimasukkan pada Bulan Ini
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">{message}</p>

          {matchedPeriods.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {matchedPeriods.map((mp) => (
                <span
                  key={mp.key}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700"
                >
                  {mp.label} • {mp.fileName} ({mp.totalRecords} baris
                  {mp.uploadedAt
                    ? `, ${new Date(mp.uploadedAt).toLocaleDateString("id-ID")}`
                    : ""}
                  )
                </span>
              ))}
            </div>
          ) : (
            isCommit &&
            fallbackPeriodKeys.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {fallbackPeriodKeys.map((pk) => (
                  <span
                    key={pk}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700"
                  >
                    {formatPeriodKeyLabel(pk)}
                  </span>
                ))}
              </div>
            )
          )}

          {isCommit && (
            <p className="text-[11px] text-slate-500 pt-1">
              Belum ada data yang disimpan pada percobaan ini. Klik tombol di bawah jika Anda yakin ingin mengimpor ulang file yang sama.
            </p>
          )}
        </div>
      </div>

      <div
        className={`flex flex-col sm:flex-row items-center justify-end gap-2.5 ${
          isCommit ? "pt-3" : "pt-2"
        } border-t border-slate-100`}
      >
        <button
          type="button"
          onClick={onCancel}
          className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Batalkan / Ganti Berkas</span>
        </button>
        <button
          type="button"
          disabled={confirmDisabled}
          onClick={onConfirm}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <span>Ya, Masukkan Lagi File Ini</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
