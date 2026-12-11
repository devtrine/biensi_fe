import React, { useState } from 'react';
import Chart from 'react-apexcharts';
import { CalendarCheck } from 'lucide-react';
import {
  formatCountPctOrZero,
  resolveAttendanceByYear,
  toPercentValue,
} from '../../lib/dashboardMetrics';
import { MONTH_NAMES_ID, MONTH_SHORT_ID } from '../../lib/months';
import type { AttendanceAggregateItem, MainDashboardResponse } from '../../types/dashboard';

interface AttendanceTrendCardProps {
  dashboardData?: MainDashboardResponse | null;
  selectedYear: string;
  selectedMonth?: string;
  activePeriodMonthNum: number;
  fullWidth: boolean;
  isOrgFilterActive?: boolean;
}

interface AttendanceStatItem {
  key: string;
  label: string;
  display: string;
  val: number;
}

function parseAttendancePct(v: string): number {
  const n = parseFloat(v.replace('%', '').trim());
  return Number.isNaN(n) ? 0 : n;
}

function buildAttendanceStatItems(
  att: AttendanceAggregateItem | null | undefined,
  avgDisplay: string
): AttendanceStatItem[] {
  const sick = formatCountPctOrZero(att?.sickCount, att?.totalEmployees);
  const permit = formatCountPctOrZero(att?.permissionCount, att?.totalEmployees);
  const leave = formatCountPctOrZero(att?.annualLeaveCount, att?.totalEmployees);
  const alpha = formatCountPctOrZero(att?.absentCount, att?.totalEmployees);

  return [
    { key: 'hadir', label: '% Hadir', display: avgDisplay, val: parseAttendancePct(avgDisplay) },
    { key: 'sakit', label: '% Sakit', display: sick, val: parseAttendancePct(sick) },
    { key: 'izin', label: '% Izin', display: permit, val: parseAttendancePct(permit) },
    { key: 'cuti', label: '% Cuti', display: leave, val: parseAttendancePct(leave) },
    { key: 'alpa', label: '% Alpa', display: alpha, val: parseAttendancePct(alpha) },
  ];
}

interface AttendanceScopeStripProps {
  title: string;
  dotColorClass: string;
  containerClass: string;
  variant: 'hq' | 'store';
  totalEmployees?: number;
  items: AttendanceStatItem[];
  hoveredKey: string | null;
  onHoverChange: (key: string | null) => void;
}

const AttendanceScopeStrip: React.FC<AttendanceScopeStripProps> = ({
  title,
  dotColorClass,
  containerClass,
  variant,
  totalEmployees,
  items,
  hoveredKey,
  onHoverChange,
}) => {
  const maxVal = Math.max(...items.map((i) => i.val));
  const maxKey = maxVal > 0 ? (items.find((i) => i.val === maxVal)?.key || null) : null;
  const activeKey = hoveredKey || maxKey;
  const isStore = variant === 'store';

  return (
    <div className={containerClass}>
      <div className="flex items-center justify-between mb-1.5 px-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${dotColorClass}`} />
          {title}
        </span>
        <span className="text-[11px] font-mono text-slate-500">
          {totalEmployees ? `${totalEmployees} Karyawan` : 'Belum ada data'}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2 text-center">
        {items.map((item) => {
          const isSelected = activeKey === item.key;
          const isMax = maxKey === item.key && maxVal > 0;

          let cardCls = 'bg-white border-slate-100 text-slate-900';
          let lblCls = 'text-slate-500 font-semibold';
          let valCls = isStore && item.key === 'hadir' ? 'text-[#C8102E]' : 'text-slate-900';

          if (isSelected) {
            if (item.key === 'hadir') {
              cardCls = isStore
                ? 'bg-red-50/90 border-red-300 ring-1 ring-red-300/70 shadow-xs'
                : 'bg-emerald-50/90 border-emerald-300 ring-1 ring-emerald-300/70 shadow-xs';
              lblCls = isStore ? 'text-[#C8102E] font-bold' : 'text-emerald-700 font-bold';
              valCls = isStore ? 'text-[#C8102E] font-black' : 'text-emerald-700 font-black';
            } else if (item.key === 'alpa') {
              cardCls = 'bg-rose-50/90 border-rose-300 ring-1 ring-rose-300/70 shadow-xs';
              lblCls = 'text-rose-700 font-bold';
              valCls = 'text-rose-700 font-black';
            } else {
              cardCls = 'bg-sky-50/90 border-sky-300 ring-1 ring-sky-300/70 shadow-xs';
              lblCls = 'text-sky-700 font-bold';
              valCls = 'text-sky-700 font-black';
            }
          }

          return (
            <div
              key={item.key}
              onMouseEnter={() => onHoverChange(item.key)}
              onMouseLeave={() => onHoverChange(null)}
              className={`p-2 rounded-lg border transition-all duration-200 cursor-pointer relative select-none hover:-translate-y-0.5 hover:shadow-xs ${cardCls}`}
              title={isMax ? `${item.label} merupakan persentase tertinggi (${item.display})` : undefined}
            >
              {isMax && (
                <span className="absolute -top-1 -right-1 flex h-2 w-2" title="Tertinggi">
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      isStore ? 'bg-red-400' : 'bg-emerald-400'
                    }`}
                  />
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      isStore ? 'bg-[#C8102E]' : 'bg-emerald-500'
                    }`}
                  />
                </span>
              )}
              <span className={`text-[10px] uppercase block transition-colors ${lblCls}`}>
                {item.label}
              </span>
              <span className={`text-sm font-bold font-mono tabular-nums transition-colors ${valCls}`}>
                {item.display}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AttendanceTrendCard: React.FC<AttendanceTrendCardProps> = ({
  dashboardData,
  selectedYear,
  selectedMonth,
  activePeriodMonthNum,
  fullWidth,
  isOrgFilterActive = false,
}) => {
  const [hoveredHqKey, setHoveredHqKey] = useState<string | null>(null);
  const [hoveredStoreKey, setHoveredStoreKey] = useState<string | null>(null);

  const { hqByMonth, storeByMonth, latestMonth } = resolveAttendanceByYear(
    dashboardData,
    selectedYear
  );

  const periodHqAtt = dashboardData?.summary?.attendanceByScope?.hq;
  const periodStoreAtt = dashboardData?.summary?.attendanceByScope?.store;

  const activeHqAtt = periodHqAtt || (latestMonth > 0 ? hqByMonth.get(latestMonth) : null);
  const activeStoreAtt = periodStoreAtt || (latestMonth > 0 ? storeByMonth.get(latestMonth) : null);

  const activeAttMonthNum =
    periodHqAtt || periodStoreAtt ? activePeriodMonthNum : latestMonth || activePeriodMonthNum;
  const activeAttPeriodBadge =
    activeAttMonthNum > 0
      ? `${MONTH_NAMES_ID[activeAttMonthNum - 1] || `Bulan ${activeAttMonthNum}`} ${selectedYear}`
      : `Tahun ${selectedYear}`;

  const hqRateNum = activeHqAtt ? toPercentValue(activeHqAtt.attendanceRate) : 0;
  const storeRateNum = activeStoreAtt ? toPercentValue(activeStoreAtt.attendanceRate) : 0;
  const avgAttendanceHq = `${hqRateNum}%`;
  const avgAttendanceStore = `${storeRateNum}%`;

  const attendanceHq: Array<number | null> = MONTH_SHORT_ID.map((_, idx) => {
    const m = idx + 1;
    const item = hqByMonth.get(m);
    if (item) return toPercentValue(item.attendanceRate);
    if (m === activePeriodMonthNum && periodHqAtt) return toPercentValue(periodHqAtt.attendanceRate);
    return null;
  });

  const attendanceStore: Array<number | null> = MONTH_SHORT_ID.map((_, idx) => {
    const m = idx + 1;
    const item = storeByMonth.get(m);
    if (item) return toPercentValue(item.attendanceRate);
    if (m === activePeriodMonthNum && periodStoreAtt) return toPercentValue(periodStoreAtt.attendanceRate);
    return null;
  });

  const attendanceChartOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'line',
      height: 260,
      toolbar: { show: false },
      fontFamily: "'Geist', sans-serif",
    },
    colors: ['#0F172A', '#C8102E'],
    stroke: {
      curve: 'smooth',
      width: [3, 2.5],
      dashArray: [0, 2],
    },
    xaxis: {
      categories: [...MONTH_SHORT_ID],
      labels: {
        style: { colors: '#64748B', fontSize: '12px' },
      },
    },
    yaxis: {
      min: 0,
      max: 100,
      labels: {
        formatter: (val) => `${val}%`,
        style: { colors: '#64748B', fontSize: '12px', fontFamily: "'Geist Mono', monospace" },
      },
    },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '12px',
    },
    markers: {
      size: 5,
      colors: ['#0F172A', '#C8102E'],
      strokeWidth: 2,
    },
    tooltip: {
      theme: 'dark',
      y: {
        formatter: (val) => (val != null ? `${val.toFixed(1)}%` : '-'),
      },
    },
  };

  const attendanceSeries = [
    { name: `% Kehadiran HQ (${avgAttendanceHq})`, data: attendanceHq },
    { name: `% Kehadiran Store (${avgAttendanceStore})`, data: attendanceStore },
  ];

  const hqStatItems = buildAttendanceStatItems(activeHqAtt, avgAttendanceHq);
  const storeStatItems = buildAttendanceStatItems(activeStoreAtt, avgAttendanceStore);

  return (
    <div
      className={`${fullWidth ? 'lg:col-span-12' : 'lg:col-span-7'} bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
              Tingkat Kehadiran Bulanan (% Kehadiran HQ vs Store)
            </h3>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-semibold text-slate-600">
              Rekap: {activeAttPeriodBadge}
            </span>
            {isOrgFilterActive && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                Agregat HQ/Store
              </span>
            )}
          </div>
        </div>

        <div className="pt-2">
          <Chart
            key={`att-${selectedYear}-${selectedMonth}-${hqRateNum}-${storeRateNum}`}
            options={attendanceChartOptions}
            series={attendanceSeries}
            type="line"
            height={250}
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-3 mt-2 border-t border-slate-100">
        <AttendanceScopeStrip
          title="HQ (Kantor Pusat)"
          dotColorClass="bg-[#0F172A]"
          containerClass="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/70"
          variant="hq"
          totalEmployees={activeHqAtt?.totalEmployees}
          items={hqStatItems}
          hoveredKey={hoveredHqKey}
          onHoverChange={setHoveredHqKey}
        />
        <AttendanceScopeStrip
          title="Store (Toko Ritel)"
          dotColorClass="bg-[#C8102E]"
          containerClass="bg-red-50/30 p-2.5 rounded-xl border border-red-100/80"
          variant="store"
          totalEmployees={activeStoreAtt?.totalEmployees}
          items={storeStatItems}
          hoveredKey={hoveredStoreKey}
          onHoverChange={setHoveredStoreKey}
        />
      </div>
    </div>
  );
};
