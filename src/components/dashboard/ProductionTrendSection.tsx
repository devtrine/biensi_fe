import React from 'react';
import Chart from 'react-apexcharts';
import { Factory } from 'lucide-react';
import { MONTH_NAMES_ID, MONTH_SHORT_ID } from '../../lib/months';
import type { ProductionHistoryItem } from '../../types/dashboard';

interface ProductionTrendSectionProps {
  productionHistory?: ProductionHistoryItem[];
  selectedYear: string;
  activePeriodYear: number;
  activePeriodMonthNum: number;
  isOrgFilterActive?: boolean;
}

export const ProductionTrendSection: React.FC<ProductionTrendSectionProps> = ({
  productionHistory,
  selectedYear,
  activePeriodYear,
  activePeriodMonthNum,
  isOrgFilterActive = false,
}) => {
  const rawProductionHistory = Array.isArray(productionHistory) ? productionHistory : [];
  const productionItems = rawProductionHistory
    .filter((item) => Number(item.year) === Number(activePeriodYear))
    .map((item) => ({
      id: item.id,
      month: Number(item.month),
      productionQty: Number(item.productionQty || 0),
      notes: item.notes || null,
    }))
    .sort((a, b) => a.month - b.month);

  const productionByMonth = new Map<number, { productionQty: number; notes: string | null }>();
  productionItems.forEach((item) => {
    productionByMonth.set(item.month, {
      productionQty: item.productionQty,
      notes: item.notes,
    });
  });

  const productionSeriesData = MONTH_SHORT_ID.map((_, idx) => {
    const entry = productionByMonth.get(idx + 1);
    return Number(entry?.productionQty || 0);
  });

  const productionBarColors = MONTH_SHORT_ID.map((_, idx) => {
    const m = idx + 1;
    const qty = productionByMonth.get(m)?.productionQty || 0;
    if (qty <= 0) return '#E2E8F0';
    return m === activePeriodMonthNum ? '#0F172A' : '#C8102E';
  });

  const filledProductionMonths = productionItems.length;
  const totalProductionYear = productionItems.reduce(
    (sum, item) => sum + Number(item.productionQty || 0),
    0
  );
  const avgProductionPerMonth =
    filledProductionMonths > 0 ? Math.round(totalProductionYear / filledProductionMonths) : 0;
  const peakProductionItem =
    productionItems.length > 0
      ? productionItems.reduce((best, cur) =>
          cur.productionQty > best.productionQty ? cur : best
        )
      : null;
  const activeMonthProductionQty =
    productionByMonth.get(activePeriodMonthNum)?.productionQty ?? 0;

  const productionChartOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'bar',
      height: 260,
      toolbar: { show: false },
      fontFamily: "'Geist', sans-serif",
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '52%',
        borderRadius: 5,
        distributed: true,
      },
    },
    colors: productionBarColors,
    legend: { show: false },
    dataLabels: { enabled: false },
    xaxis: {
      categories: [...MONTH_SHORT_ID],
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: {
          colors: '#64748B',
          fontSize: '12px',
          fontWeight: 600,
        },
      },
    },
    yaxis: {
      labels: {
        formatter: (val) =>
          val >= 1000
            ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}rb`
            : `${Math.round(val)}`,
        style: {
          colors: '#64748B',
          fontSize: '12px',
          fontFamily: "'Geist Mono', monospace",
        },
      },
    },
    tooltip: {
      theme: 'dark',
      y: {
        formatter: (val) =>
          val != null && val > 0
            ? `${Math.round(val).toLocaleString('id-ID')} Unit`
            : 'Belum ada data',
      },
    },
  };

  const productionChartSeries = [
    { name: 'Realisasi Produksi', data: productionSeriesData },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Factory className="w-4 h-4 text-slate-700" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
                Tren Realisasi Jumlah Produksi ({selectedYear})
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {isOrgFilterActive && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                  Agregat Corporate
                </span>
              )}
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200/80">
                {filledProductionMonths}/12 Bulan • Total: {totalProductionYear.toLocaleString('id-ID')} Unit
              </span>
            </div>
          </div>

          <div className="pt-3">
            <Chart
              key={`prod-${selectedYear}-${activePeriodMonthNum}-${totalProductionYear}`}
              options={productionChartOptions}
              series={productionChartSeries}
              type="bar"
              height={260}
            />
          </div>
        </div>

        <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-3 gap-3">
          <div className="bg-slate-50 p-2.5 rounded-xl text-center">
            <span className="text-xs text-slate-500 uppercase font-semibold block mb-0.5">
              Total Produksi ({selectedYear})
            </span>
            <span className="text-base font-bold font-mono text-slate-900 tabular-nums">
              {totalProductionYear.toLocaleString('id-ID')} Unit
            </span>
          </div>
          <div className="bg-red-50/60 border border-red-100 p-2.5 rounded-xl text-center">
            <span className="text-xs text-slate-900 uppercase font-bold block mb-0.5">
              Rata-rata / Bulan
            </span>
            <span className="text-base font-bold font-mono text-[#C8102E] tabular-nums">
              {avgProductionPerMonth.toLocaleString('id-ID')} Unit
            </span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl text-center">
            <span className="text-xs text-slate-500 uppercase font-semibold block mb-0.5">
              Bulan Tertinggi
            </span>
            <span className="text-base font-bold font-mono text-slate-900 tabular-nums">
              {peakProductionItem
                ? `${MONTH_NAMES_ID[peakProductionItem.month - 1]} (${peakProductionItem.productionQty.toLocaleString('id-ID')})`
                : '-'}
            </span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
            <div className="flex items-center gap-2">
              <Factory className="w-4 h-4 text-slate-700" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
                Data Realisasi Jumlah Produksi ({selectedYear})
              </h3>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200/80">
              {filledProductionMonths} Data
            </span>
          </div>

          <div className="mt-3 max-h-[290px] overflow-y-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Bulan</th>
                  <th className="py-2.5 px-3 text-right">Jumlah Produksi</th>
                  {/* <th className="py-2.5 px-3">Catatan</th> */}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productionItems.length > 0 ? (
                  productionItems.map((item) => {
                    const isActiveMonth = item.month === activePeriodMonthNum;
                    return (
                      <tr
                        key={item.id || item.month}
                        className={
                          isActiveMonth
                            ? 'bg-red-50/60'
                            : 'hover:bg-slate-50/80 transition-colors'
                        }
                      >
                        <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                          <span>{MONTH_NAMES_ID[item.month - 1] || `Bulan ${item.month}`}</span>
                          {isActiveMonth && (
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#C8102E] text-white">
                              Aktif
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                          {item.productionQty.toLocaleString('id-ID')} Unit
                        </td>
                        {/* <td className="py-2.5 px-3 text-slate-500 truncate max-w-[140px]">
                          {item.notes || '-'}
                        </td> */}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-400">
                      Belum ada data realisasi jumlah produksi untuk tahun {selectedYear}. Silakan impor melalui menu Import Data.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pt-3.5 mt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>Bulan Aktif ({MONTH_NAMES_ID[activePeriodMonthNum - 1] || activePeriodMonthNum})</span>
          <span className="font-mono font-bold text-slate-900">
            {activeMonthProductionQty > 0
              ? `${activeMonthProductionQty.toLocaleString('id-ID')} Unit`
              : 'Belum diinput'}
          </span>
        </div>
      </div>
    </div>
  );
};
