// import React, { useState } from "react"
// import { Factory, Plus, Pencil, Trash2, Check, X, RefreshCw } from "lucide-react"
// import {
//   useCreateProduction,
//   useDeleteProduction,
//   useProductionList,
//   useUpdateProduction,
// } from "../../hooks/use-production"
// import type { ProductionRecord } from "../../services/production.service"
// import { getErrorMessage } from "../../lib/api/client"
// import { PRODUCTION_MONTH_OPTIONS } from "../../lib/productionTemplate"

// interface ProductionRecordsPanelProps {
//   year: number
//   canCreate: boolean
//   canEdit: boolean
//   canDelete: boolean
// }

// export const ProductionRecordsPanel: React.FC<ProductionRecordsPanelProps> = ({
//   year,
//   canCreate,
//   canEdit,
//   canDelete,
// }) => {
//   const { data, isLoading, isError, error } = useProductionList(year, true)
//   const createMut = useCreateProduction()
//   const updateMut = useUpdateProduction()
//   const deleteMut = useDeleteProduction()

//   const [isFormOpen, setIsFormOpen] = useState(false)
//   const [editingId, setEditingId] = useState<string | null>(null)
//   const [month, setMonth] = useState<number>(new Date().getMonth() + 1)
//   const [yearOverride, setYearOverride] = useState<number | null>(null)
//   const effectiveFormYear = yearOverride ?? year
//   const [productionQty, setProductionQty] = useState<string>("")
//   const [notes, setNotes] = useState<string>("")
//   const [formError, setFormError] = useState<string | null>(null)

//   const items = data?.items || []
//   const currentYearSummary = data?.yearlySummary?.find((s) => s.year === year)
//   const totalQty =
//     currentYearSummary?.totalProductionQty ??
//     items.reduce((acc, item) => acc + Number(item.productionQty || 0), 0)

//   const isMutating = createMut.isPending || updateMut.isPending || deleteMut.isPending

//   const openCreateForm = () => {
//     setEditingId(null)
//     setMonth(new Date().getMonth() + 1)
//     setYearOverride(null)
//     setProductionQty("")
//     setNotes("")
//     setFormError(null)
//     setIsFormOpen(true)
//   }

//   const openEditForm = (rec: ProductionRecord) => {
//     setEditingId(rec.id)
//     setMonth(rec.month ?? 1)
//     setYearOverride(rec.year ?? year)
//     setProductionQty(String(rec.productionQty ?? 0))
//     setNotes(rec.notes || "")
//     setFormError(null)
//     setIsFormOpen(true)
//   }

//   const closeForm = () => {
//     setIsFormOpen(false)
//     setEditingId(null)
//     setYearOverride(null)
//     setFormError(null)
//   }

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault()
//     setFormError(null)

//     const trimmedQty = productionQty.trim()
//     const parsedQty = trimmedQty === "" ? Number.NaN : Number(trimmedQty)
//     if (!Number.isFinite(parsedQty) || parsedQty < 0) {
//       setFormError("Jumlah Produksi harus berupa angka >= 0 tanpa teks satuan.")
//       return
//     }
//     if (!Number.isInteger(effectiveFormYear) || effectiveFormYear < 2020 || effectiveFormYear > 2100) {
//       setFormError("Tahun harus berupa 4 digit angka yang valid (contoh: 2026).")
//       return
//     }

//     const cleanNotes = notes.trim() ? notes.trim() : null

//     try {
//       if (editingId) {
//         await updateMut.mutateAsync({
//           id: editingId,
//           payload: {
//             month,
//             year: effectiveFormYear,
//             productionQty: parsedQty,
//             notes: cleanNotes,
//           },
//         })
//       } else {
//         await createMut.mutateAsync({
//           month,
//           year: effectiveFormYear,
//           productionQty: parsedQty,
//           notes: cleanNotes,
//         })
//       }
//       closeForm()
//     } catch (err) {
//       setFormError(getErrorMessage(err))
//     }
//   }

//   const handleDelete = async (rec: ProductionRecord) => {
//     const label = `${rec.monthName || rec.month} ${rec.year}`
//     if (!window.confirm(`Hapus data realisasi produksi periode ${label}?`)) {
//       return
//     }
//     setFormError(null)
//     try {
//       await deleteMut.mutateAsync(rec.id)
//     } catch (err) {
//       setFormError(getErrorMessage(err))
//     }
//   }

//   return (
//     <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
//       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
//         <div>
//           <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
//             <Factory className="w-4 h-4 text-slate-600" />
//             <span>Data Realisasi Jumlah Produksi — Tahun {year}</span>
//           </h3>
//           <p className="text-[11px] text-slate-500 mt-0.5">
//             Digunakan untuk menghitung rasio produktivitas Supply Chain (Realisasi Jumlah Produksi / Supply Chain).
//           </p>
//         </div>

//         <div className="flex flex-wrap items-center gap-2">
//           <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-mono font-bold">
//             {items.length} Bulan • Total: {totalQty.toLocaleString("id-ID")} Unit
//           </span>
//           {canCreate && (
//             <button
//               type="button"
//               onClick={openCreateForm}
//               disabled={isMutating}
//               className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
//             >
//               <Plus className="w-3.5 h-3.5" />
//               <span>Input / Upsert Manual</span>
//             </button>
//           )}
//         </div>
//       </div>

//       {formError && (
//         <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
//           {formError}
//         </div>
//       )}

//       {isFormOpen && (
//         <form
//           onSubmit={handleSubmit}
//           className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
//         >
//           <div className="flex items-center justify-between">
//             <span className="text-xs font-bold text-slate-800">
//               {editingId ? "Edit Realisasi Produksi" : "Tambah / Perbarui Realisasi Produksi"}
//             </span>
//             <button
//               type="button"
//               onClick={closeForm}
//               className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
//               aria-label="Tutup form produksi"
//             >
//               <X className="w-4 h-4" />
//             </button>
//           </div>

//           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
//             <div>
//               <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
//                 Bulan
//               </label>
//               <select
//                 value={month}
//                 onChange={(e) => setMonth(Number(e.target.value))}
//                 className="w-full px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg"
//               >
//                 {PRODUCTION_MONTH_OPTIONS.map((mName, idx) => (
//                   <option key={mName} value={idx + 1}>
//                     {mName}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div>
//               <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
//                 Tahun
//               </label>
//               <input
//                 type="number"
//                 min={2020}
//                 max={2100}
//                 value={effectiveFormYear}
//                 onChange={(e) => setYearOverride(Number(e.target.value))}
//                 className="w-full px-3 py-2 text-xs font-mono font-medium text-slate-800 bg-white border border-slate-200 rounded-lg"
//                 required
//               />
//             </div>

//             <div>
//               <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
//                 Jumlah Produksi (Unit)
//               </label>
//               <input
//                 type="number"
//                 min={0}
//                 step="any"
//                 placeholder="Contoh: 42500"
//                 value={productionQty}
//                 onChange={(e) => setProductionQty(e.target.value)}
//                 className="w-full px-3 py-2 text-xs font-mono font-medium text-slate-800 bg-white border border-slate-200 rounded-lg"
//                 required
//               />
//             </div>

//             <div>
//               <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
//                 Catatan (Opsional)
//               </label>
//               <input
//                 type="text"
//                 placeholder="Keterangan periode..."
//                 value={notes}
//                 onChange={(e) => setNotes(e.target.value)}
//                 className="w-full px-3 py-2 text-xs text-slate-800 bg-white border border-slate-200 rounded-lg"
//               />
//             </div>
//           </div>

//           <div className="flex items-center justify-end gap-2 pt-1">
//             <button
//               type="button"
//               onClick={closeForm}
//               className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
//             >
//               Batal
//             </button>
//             <button
//               type="submit"
//               disabled={isMutating}
//               className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
//             >
//               <Check className="w-3.5 h-3.5" />
//               <span>{isMutating ? "Menyimpan..." : "Simpan"}</span>
//             </button>
//           </div>
//         </form>
//       )}

//       {isLoading ? (
//         <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
//           <RefreshCw className="w-4 h-4 animate-spin" />
//           <span>Memuat data realisasi produksi...</span>
//         </div>
//       ) : isError ? (
//         <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
//           {getErrorMessage(error)}
//         </div>
//       ) : items.length === 0 ? (
//         <div className="py-6 text-center text-xs text-slate-400 font-mono">
//           Belum ada data realisasi produksi untuk tahun {year}. Unggah Excel atau gunakan tombol Input Manual.
//         </div>
//       ) : (
//         <div className="overflow-x-auto">
//           <table className="w-full text-left text-xs">
//             <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
//               <tr>
//                 <th className="py-2.5 px-3">Bulan</th>
//                 <th className="py-2.5 px-3">Tahun</th>
//                 <th className="py-2.5 px-3 text-right">Jumlah Produksi</th>
//                 <th className="py-2.5 px-3">Catatan</th>
//                 {(canEdit || canDelete) && <th className="py-2.5 px-3 text-right">Aksi</th>}
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-slate-100">
//               {items.map((rec) => (
//                 <tr key={rec.id} className="hover:bg-slate-50/70">
//                   <td className="py-2.5 px-3 font-semibold text-slate-900">
//                     {rec.monthName || rec.month || "-"}
//                   </td>
//                   <td className="py-2.5 px-3 font-mono text-slate-700">{rec.year ?? "-"}</td>
//                   <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
//                     {Number(rec.productionQty || 0).toLocaleString("id-ID")}
//                   </td>
//                   <td className="py-2.5 px-3 text-slate-600">{rec.notes || "-"}</td>
//                   {(canEdit || canDelete) && (
//                     <td className="py-2.5 px-3 text-right">
//                       <div className="inline-flex items-center gap-1.5">
//                         {canEdit && (
//                           <button
//                             type="button"
//                             onClick={() => openEditForm(rec)}
//                             disabled={isMutating}
//                             className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
//                             title="Edit data produksi"
//                           >
//                             <Pencil className="w-3.5 h-3.5" />
//                           </button>
//                         )}
//                         {canDelete && (
//                           <button
//                             type="button"
//                             onClick={() => handleDelete(rec)}
//                             disabled={isMutating}
//                             className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
//                             title="Hapus data produksi"
//                           >
//                             <Trash2 className="w-3.5 h-3.5" />
//                           </button>
//                         )}
//                       </div>
//                     </td>
//                   )}
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       )}
//     </div>
//   )
// }
