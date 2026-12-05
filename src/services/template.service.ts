import ExcelJS from "exceljs"
import {
  RECRUITMENT_KPI_TEMPLATE_ROWS,
  TEMPLATE_DEFINITIONS,
  type ExcelRow,
  type TemplateDefinition,
} from "../data/templateRows"
import {
  applyProductionSheetValidation,
  getProductionTemplateSheets,
  PRODUCTION_TEMPLATE_FILENAME,
} from "../lib/productionTemplate"

export { RECRUITMENT_KPI_TEMPLATE_ROWS }
export type { TemplateDefinition }

async function exportWorkbookWithExcelJS(
  sheets: { sheetName: string; rows: ExcelRow[] }[],
  fileName: string
) {
  const wb = new ExcelJS.Workbook()
  wb.creator = "Biensi HR Dashboard"
  wb.created = new Date()

  sheets.forEach((s) => {
    const ws = wb.addWorksheet(s.sheetName.substring(0, 31), {
      views: [{ state: "frozen", ySplit: 1 }],
    })

    const isWlkp = s.sheetName.toLowerCase().includes("wlkp")

    s.rows.forEach((row, rowIdx) => {
      const addedRow = ws.addRow(row)

      if (rowIdx === 0) {
        addedRow.height = isWlkp ? 28 : 26
        addedRow.eachCell((cell) => {
          if (isWlkp) {
            // KHUSUS WLKPP / WLKP dll: DESIGN HITAM PUTIH SEPERTI YANG DIKIRIM USER
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FF000000" },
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
            cell.border = {
              top: { style: "thin", color: { argb: "FF000000" } },
              bottom: { style: "thin", color: { argb: "FF000000" } },
              left: { style: "thin", color: { argb: "FF333333" } },
              right: { style: "thin", color: { argb: "FF333333" } },
            }
          } else {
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
            cell.border = {
              top: { style: "thin", color: { argb: "FF334155" } },
              bottom: { style: "thin", color: { argb: "FF334155" } },
              left: { style: "thin", color: { argb: "FF334155" } },
              right: { style: "thin", color: { argb: "FF334155" } },
            }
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
          cell.border = {
            top: { style: "thin", color: { argb: "FFE2E8F0" } },
            bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
            left: { style: "thin", color: { argb: "FFE2E8F0" } },
            right: { style: "thin", color: { argb: "FFE2E8F0" } },
          }
          if (typeof cell.value === "number") {
            cell.alignment = { vertical: "middle", horizontal: "right" }
          } else if (
            typeof cell.value === "string" &&
            (cell.value.match(/^\d{4}-\d{2}-\d{2}$/) ||
              cell.value === "-" ||
              cell.value === "TETAP" ||
              cell.value === "KONTRAK" ||
              cell.value === "Aktif")
          ) {
            cell.alignment = { vertical: "middle", horizontal: "center" }
          } else {
            cell.alignment = { vertical: "middle", horizontal: "left" }
          }
        })
      }
    })

    ws.columns.forEach((col) => {
      let maxLen = 12
      col.eachCell?.({ includeEmpty: false }, (cell) => {
        const valStr = cell.value ? String(cell.value) : ""
        if (valStr.length > maxLen) {
          maxLen = Math.min(valStr.length + 3, 40)
        }
      })
      col.width = maxLen
    })

    if (s.sheetName === "Data Produksi") {
      applyProductionSheetValidation(ws)
    }
  })

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}

export async function downloadExcelTemplate(moduleKey: string) {
  if (moduleKey === "auto") {
    const allSheets: { sheetName: string; rows: ExcelRow[] }[] = [
      ...TEMPLATE_DEFINITIONS.demografi_ho.sheets,
      ...TEMPLATE_DEFINITIONS.demografi_store.sheets,
      ...TEMPLATE_DEFINITIONS.movement.sheets,
      ...TEMPLATE_DEFINITIONS.compliance.sheets,
      ...TEMPLATE_DEFINITIONS.attendance.sheets,
      ...TEMPLATE_DEFINITIONS.sp.sheets,
      ...TEMPLATE_DEFINITIONS.sales.sheets,
      ...TEMPLATE_DEFINITIONS.fraud.sheets,
      ...TEMPLATE_DEFINITIONS.bipartit.sheets,
      {
        sheetName: "Recruitment_KPI",
        rows: RECRUITMENT_KPI_TEMPLATE_ROWS,
      },
      getProductionTemplateSheets()[0],
    ]

    await exportWorkbookWithExcelJS(
      allSheets,
      "Template_Induk_HR_Monitoring_Dashboard.xlsx"
    )
    return
  }

  if (moduleKey === "production") {
    await exportWorkbookWithExcelJS(
      getProductionTemplateSheets(),
      PRODUCTION_TEMPLATE_FILENAME
    )
    return
  }

  const def = TEMPLATE_DEFINITIONS[moduleKey]
  if (!def) {
    throw new Error(`Template untuk modul "${moduleKey}" tidak ditemukan.`)
  }

  await exportWorkbookWithExcelJS(def.sheets, def.fileName)
}
