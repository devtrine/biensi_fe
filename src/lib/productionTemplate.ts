import ExcelJS from "exceljs"

export const PRODUCTION_MONTH_OPTIONS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const

export const PRODUCTION_TEMPLATE_FILENAME = "Template_Realisasi_Produksi.xlsx"

export interface ProductionTemplateSheet {
  sheetName: string
  rows: Array<Array<string | number>>
}

export function getProductionTemplateSheets(
  year: number = new Date().getFullYear()
): ProductionTemplateSheet[] {
  return [
    {
      sheetName: "Data Produksi",
      rows: [
        ["Bulan", "Tahun", "Jumlah Produksi"],
        ["Januari", year, 42500],
        ["Februari", year, 44100],
        ["Maret", year, 46800],
        ["April", year, 43900],
        ["Mei", year, 47200],
        ["Juni", year, 48500],
      ],
    },
    {
      sheetName: "Panduan & Aturan",
      rows: [
        ["Kolom / Aturan", "Keterangan"],
        [
          "Bulan",
          "Nama bulan periode laporan (contoh: Januari, Februari, ..., Desember). Sudah tersedia dropdown pilihan.",
        ],
        [
          "Tahun",
          `Tahun periode laporan dalam format 4 digit angka (contoh: ${year}). Mendukung input lintas tahun (multi-tahun) dalam satu sheet.`,
        ],
        [
          "Jumlah Produksi",
          "Total realisasi jumlah produksi pada bulan dan tahun tersebut (angka tanpa teks satuan).",
        ],
        [
          "Pemisah Tahun (Opsional)",
          'Anda dapat langsung menulis tahun berbeda pada kolom Tahun, atau menyisipkan baris kosong / judul tahun (misal: "TAHUN 2025") sebagai pemisah.',
        ],
      ],
    },
  ]
}

export function applyProductionSheetValidation(
  ws: ExcelJS.Worksheet,
  maxRow: number = 100
): void {
  const monthFormula = `"${PRODUCTION_MONTH_OPTIONS.join(",")}"`
  for (let row = 2; row <= maxRow; row++) {
    ws.getCell(`A${row}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [monthFormula],
      showErrorMessage: true,
      errorStyle: "warning",
      errorTitle: "Pilihan Bulan",
      error: "Pilih nama bulan dari Januari sampai Desember.",
    }
  }
}

export function buildProductionTemplateWorkbook(
  year: number = new Date().getFullYear()
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook()
  wb.creator = "Biensi HR Dashboard"
  wb.created = new Date()

  const sheets = getProductionTemplateSheets(year)
  sheets.forEach((s) => {
    const ws = wb.addWorksheet(s.sheetName.substring(0, 31), {
      views: [{ state: "frozen", ySplit: 1 }],
    })

    s.rows.forEach((row, rowIdx) => {
      const addedRow = ws.addRow(row)
      if (rowIdx === 0) {
        addedRow.height = 26
        addedRow.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF0F172A" },
          }
          cell.font = {
            name: "Calibri",
            size: 11,
            bold: true,
            color: { argb: "FFFFFFFF" },
          }
          cell.alignment = {
            vertical: "middle",
            horizontal: "center",
            wrapText: true,
          }
        })
      } else {
        addedRow.height = 20
        addedRow.eachCell((cell) => {
          cell.font = {
            name: "Calibri",
            size: 10,
            color: { argb: "FF0F172A" },
          }
          cell.alignment = {
            vertical: "middle",
            horizontal: typeof cell.value === "number" ? "right" : "left",
          }
        })
      }
    })

    if (s.sheetName === "Data Produksi") {
      ws.columns = [{ width: 18 }, { width: 12 }, { width: 22 }]
      applyProductionSheetValidation(ws)
    } else {
      ws.columns = [{ width: 26 }, { width: 95 }]
    }
  })

  return wb
}
