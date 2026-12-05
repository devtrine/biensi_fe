export const MONTH_NAMES_ID = [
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

export const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const

export const MONTH_OPTIONS = MONTH_NAMES_ID.map((name, idx) => {
  const num = idx + 1
  return {
    id: String(num),
    label: `${String(num).padStart(2, "0")} - ${name}`,
    name,
  }
})

export function formatPeriodKeyLabel(periodKey: string): string {
  const [yStr, mStr] = periodKey.split("-")
  const m = Number(mStr)
  if (!yStr || !m || m < 1 || m > 12) return periodKey
  return `${MONTH_NAMES_ID[m - 1]} ${yStr}`
}
