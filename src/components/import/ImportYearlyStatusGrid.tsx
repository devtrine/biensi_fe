import React from "react"
import { Calendar } from "lucide-react"
import { MONTH_NAMES_ID } from "../../lib/months"
import type { ImportMonthStatus, ImportYearlyStatusResponse } from "../../services/import.service"

interface ImportYearlyStatusGridProps {
  moduleLabel: string
  statusYear: number
  statusYearOptions: number[]
  onStatusYearChange: (year: number) => void
  yearlyStatus?: ImportYearlyStatusResponse
  selectedFile: File | null
  detectedPeriodsSet: Set<string>
}

export const ImportYearlyStatusGrid: React.FC<ImportYearlyStatusGridProps> = ({
  moduleLabel,
  statusYear,
  statusYearOptions,
  onStatusYearChange,
  yearlyStatus,
  selectedFile,
  detectedPeriodsSet,
}) => {
  const months: ImportMonthStatus[] =
    yearlyStatus?.months ||
    MONTH_NAMES_ID.map((monthName, idx) => ({
      year: statusYear,
      month: idx + 1,
      monthName,
      periodId: null,
      status: "BELUM_DIINPUT" as const,
      isInputted: false,
      fileName: null,
      files: [] as string[],
      totalRecords: 0,
      lastBatchId: null,
      uploadedAt: null,
    }))

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-500" />
            <span>Status Input &amp; Identifikasi File Excel — {moduleLabel}</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Pantau bulan yang sudah atau belum diinput beserta nama file Excel sumbernya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {yearlyStatus && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50/60 text-emerald-700/85 border border-emerald-200/70">
                Sudah: {yearlyStatus.summary.inputtedMonths}/12
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-50 text-slate-600 border border-slate-200">
                Belum: {yearlyStatus.summary.uninputtedMonths}
              </span>
            </div>
          )}
          <select
            value={statusYear}
            onChange={(e) => onStatusYearChange(Number(e.target.value))}
            className="px-3 py-1.5 text-xs font-mono font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
            aria-label="Pilih Tahun Status Import"
          >
            {statusYearOptions.map((yr) => (
              <option key={yr} value={yr}>
                Tahun {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 overflow-visible">
        {months.map((m, idx) => {
          const pKey = `${statusYear}-${String(m.month).padStart(2, "0")}`
          const isTargetedBySelectedFile = Boolean(selectedFile) && detectedPeriodsSet.has(pKey)
          const edgeAlignClass =
            idx % 6 === 0
              ? "left-0"
              : idx % 6 === 5
                ? "right-0"
                : "left-1/2 -translate-x-1/2"
          return (
            <div
              key={m.month}
              className={`relative group p-3 rounded-xl border text-left transition-all ${
                isTargetedBySelectedFile
                  ? "border-slate-500 bg-slate-100/70 ring-1 ring-slate-400/25"
                  : m.isInputted
                    ? "border-slate-200 border-l-4 border-l-emerald-500/60 bg-white hover:border-slate-300"
                    : "border-slate-200/90 bg-slate-50/50 hover:border-slate-300"
              }`}
            >
              {/* Tooltip Hover Detail File yang Diimport */}
              <div
                role="tooltip"
                className={`pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute bottom-full ${edgeAlignClass} mb-2 z-50 w-72 p-3 rounded-xl bg-slate-900 text-white shadow-xl border border-slate-700/80 text-left space-y-1.5`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5">
                  <span className="text-xs font-bold text-white">
                    {m.monthName} {statusYear}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                      m.isInputted
                        ? "bg-emerald-500/15 text-emerald-200"
                        : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    {m.isInputted ? "Sudah Diinput" : "Belum Diinput"}
                  </span>
                </div>

                {m.isInputted ? (
                  <div className="space-y-1 text-[11px]">
                    <div className="text-slate-400">File diimport:</div>
                    <div className="font-mono text-slate-100 break-all font-semibold">
                      {m.fileName || "Data tersimpan (nama file belum tercatat)"}
                    </div>
                    {m.files && m.files.length > 1 && (
                      <div className="pt-1 border-t border-slate-800 space-y-0.5">
                        <div className="text-[10px] text-slate-400">Riwayat file lain:</div>
                        {m.files.slice(1, 4).map((fn) => (
                          <div key={fn} className="text-[10px] font-mono text-slate-300 break-all">
                            • {fn}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-300 pt-0.5">
                      {m.totalRecords} baris
                      {m.uploadedAt
                        ? ` • ${new Date(m.uploadedAt).toLocaleString("id-ID")}`
                        : ""}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-300">
                    Belum ada file yang diimport pada bulan ini.
                  </div>
                )}

                {isTargetedBySelectedFile && selectedFile && (
                  <div className="pt-1 border-t border-slate-700 text-[10px] font-mono text-slate-200 break-all">
                    File baru terpilih: {selectedFile.name}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-slate-900">{m.monthName}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                    m.isInputted
                      ? "bg-emerald-50/70 text-emerald-700/85 border-emerald-200/70"
                      : "bg-slate-100 text-slate-500 border-slate-200/70"
                  }`}
                >
                  {m.isInputted ? "Sudah" : "Belum"}
                </span>
              </div>

              {m.isInputted ? (
                <div className="mt-1.5 space-y-0.5">
                  <div className="text-[11px] font-mono text-slate-800 truncate font-medium">
                    {m.fileName || "Data tersimpan"}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {m.totalRecords} baris
                    {m.uploadedAt
                      ? ` • ${new Date(m.uploadedAt).toLocaleDateString("id-ID")}`
                      : ""}
                  </div>
                </div>
              ) : (
                <div className="mt-1.5 text-[10px] text-slate-400">Belum ada data</div>
              )}

              {isTargetedBySelectedFile && selectedFile && (
                <div className="mt-1.5 px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700 border border-slate-300/70 text-[10px] font-mono truncate">
                  File baru: {selectedFile.name}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
