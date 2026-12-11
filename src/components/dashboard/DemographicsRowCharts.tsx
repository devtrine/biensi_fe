import React from 'react';
import Chart from 'react-apexcharts';
import { PieChart as PieIcon, Layers } from 'lucide-react';
import { extractGenderCounts } from '../../lib/dashboardMetrics';
import type { Demographics } from '../../types/dashboard';

interface DemographicsRowChartsProps {
  apiDemo?: Demographics;
  selectedScope: 'corporate' | 'hq' | 'store';
  selectedYear: string;
  selectedMonth?: string;
  activePeriodLabel: string;
  totalHeadcount: number;
  filterKey?: string;
}

const STANDARD_14_LEVELS = [
  'CEO/Director', 'VP', 'Manager', 'Asst Man', 'Head', 'Asst Head',
  'Leader', 'Staff', 'Operator', 'Store Leader', 'Asst Store Leader',
  'Kasir', 'Vm Store', 'Sales Advisor',
];

const normalizeDisplayLevelName = (level: string): string => {
  if (level === 'Direktur/CEO' || level === 'Director/CEO') return 'CEO/Director';
  if (level === 'GM/VP') return 'VP';
  return level;
};

const AGE_CATEGORIES = [
  '< 21 Thn',
  '21 – 25 Thn',
  '26 – 30 Thn',
  '31 – 40 Thn',
  '41 – 49 Thn',
  '50 – 60 Thn',
  '> 60 Thn',
];

const TENURE_LABELS = [
  '< 1 tahun',
  '1 – 3 tahun',
  '3 – 5 tahun',
  '> 5 – 7 tahun',
  '> 7 – 10 tahun',
  '> 10 tahun',
];

const TENURE_COLORS = ['#38BDF8', '#0F172A', '#F59E0B', '#16A34A', '#6366F1', '#C8102E'];

const LEVEL_COLORS = [
  '#0F172A',
  '#1E293B',
  '#334155',
  '#475569',
  '#0284C7',
  '#0EA5E9',
  '#2563EB',
  '#64748B',
  '#475569',
  '#991B1B',
  '#B91C1C',
  '#DC2626',
  '#EA580C',
  '#C8102E',
];

export const DemographicsRowCharts: React.FC<DemographicsRowChartsProps> = ({
  apiDemo,
  selectedScope,
  selectedYear,
  selectedMonth,
  activePeriodLabel,
  totalHeadcount,
  filterKey = 'all',
}) => {
  const { male: genderLaki, female: genderPerempuan } = extractGenderCounts(
    apiDemo?.distribution?.byGender
  );
  const genderSeries = [genderLaki, genderPerempuan];
  const genderTotal = genderLaki + genderPerempuan;
  const genderLakiPct = genderTotal > 0 ? Number(((genderLaki / genderTotal) * 100).toFixed(1)) : 0;
  const genderPerempuanPct = genderTotal > 0 ? Number(((genderPerempuan / genderTotal) * 100).toFixed(1)) : 0;

  const genderDonutOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'donut',
      fontFamily: "'Geist', sans-serif",
    },
    colors: ['#0F172A', '#C8102E'],
    labels: ['Laki-laki', 'Perempuan'],
    dataLabels: { enabled: false },
    legend: { show: false },
    stroke: { width: 2, colors: ['#ffffff'] },
    plotOptions: {
      pie: {
        donut: {
          size: '70%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'TOTAL',
              color: '#64748B',
              fontSize: '13px',
              fontFamily: "'Geist', sans-serif",
              fontWeight: 700,
              formatter: () => genderTotal.toLocaleString(),
            },
          },
        },
      },
    },
    tooltip: { theme: 'dark' },
  };

  const rawAge = apiDemo?.distribution?.byAgeBracket || {};
  const ageCounts = [
    rawAge.under21 || 0,
    rawAge.age21To25 || 0,
    rawAge.age26To30 || 0,
    rawAge.age31To40 || 0,
    rawAge.age40To50 || 0,
    rawAge.age50To60 || 0,
    rawAge.over60 || 0,
  ];
  const agePercentages = ageCounts.map((cnt) =>
    totalHeadcount > 0 ? Number(((cnt / totalHeadcount) * 100).toFixed(1)) : 0
  );
  const avgAgeDisplay = apiDemo?.avgAgeAtPeriod ?? apiDemo?.avgAge ?? 0;

  const rawTenure = apiDemo?.distribution?.byTenureBracket || {};
  const tenureCounts = [
    rawTenure.under1Year || 0,
    rawTenure.tenure1To3Years ?? rawTenure.year1To3 ?? 0,
    rawTenure.tenure3To5Years ?? rawTenure.year3To5 ?? 0,
    rawTenure.tenure5To7Years || 0,
    rawTenure.tenure7To10Years || 0,
    rawTenure.over10Years || 0,
  ];
  const avgTenureDisplay = apiDemo?.avgTenureYears ?? apiDemo?.avgTenure ?? 0;
  const tenureOver3Count = tenureCounts.slice(2).reduce((sum, n) => sum + n, 0);

  const rawEmployeeLevels =
    Array.isArray(apiDemo?.distribution?.byEmployeeLevel) &&
    apiDemo.distribution.byEmployeeLevel.length > 0
      ? apiDemo.distribution.byEmployeeLevel.map((item) => ({
          ...item,
          level: normalizeDisplayLevelName(item.level),
        }))
      : STANDARD_14_LEVELS.map((level) => ({ level, count: 0 }));

  const employeeLevels = rawEmployeeLevels.map((item) => ({
    ...item,
    percentage: totalHeadcount > 0 ? Number(((item.count / totalHeadcount) * 100).toFixed(1)) : 0,
  }));

  const levelFunnelOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'bar',
      height: 420,
      toolbar: { show: false },
      fontFamily: "'Geist', sans-serif",
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 4,
        barHeight: '75%',
        distributed: true,
      },
    },
    colors: LEVEL_COLORS,
    dataLabels: {
      enabled: true,
      textAnchor: 'start',
      formatter: (_val, opt?: { dataPointIndex: number }) => {
        const idx = opt?.dataPointIndex ?? 0;
        const item = employeeLevels[idx] || employeeLevels[0];
        return `${item.count} (${item.percentage}%)`;
      },
      offsetX: 8,
      style: {
        fontSize: '11px',
        fontFamily: "'Geist Mono', monospace",
        colors: ['#0F172A'],
      },
    },
    xaxis: {
      categories: employeeLevels.map((l) => l.level),
      labels: { show: false },
    },
    yaxis: {
      labels: {
        style: {
          colors: '#334155',
          fontSize: '11px',
          fontWeight: 600,
        },
      },
    },
    legend: { show: false },
    tooltip: {
      theme: 'dark',
      y: {
        formatter: (val) => `${val} Orang`,
      },
    },
  };

  const levelSeries = [
    {
      name: 'Jumlah Karyawan',
      data: employeeLevels.map((l) => l.count),
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 font-heading">
                Komposisi Gender
              </h3>
              <span className="text-[11px] font-mono text-slate-500">{activePeriodLabel}</span>
            </div>
            <PieIcon className="w-4 h-4 text-slate-400" />
          </div>

          <div className="py-2 flex justify-center">
            <Chart
              key={`gender-${selectedScope}-${selectedYear}-${selectedMonth}-${filterKey}-${genderTotal}`}
              options={genderDonutOptions}
              series={genderSeries}
              type="donut"
              width="100%"
              height={190}
            />
          </div>

          <div className="space-y-2 pt-1 text-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0F172A]" /> Laki-laki
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {genderLaki} <span className="text-slate-500 font-normal text-xs">({genderLakiPct}%)</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C8102E]" /> Perempuan
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {genderPerempuan} <span className="text-slate-500 font-normal text-xs">({genderPerempuanPct}%)</span>
              </span>
            </div>
          </div>
        </div>
        <div className="pt-3 mt-3 border-t border-slate-100 text-xs font-medium text-slate-600">
          Representasi seimbang di gerai ritel &amp; kantor pusat.
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 font-heading">
                Distribusi Usia
              </h3>
              <span className="text-[11px] font-mono text-slate-500">{activePeriodLabel}</span>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-500">
              Rata-rata {avgAgeDisplay}th
            </span>
          </div>

          <div className="space-y-2 pt-2.5">
            {AGE_CATEGORIES.map((cat, idx) => {
              const count = ageCounts[idx];
              const pct = agePercentages[idx];
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-slate-800 font-medium">{cat}</span>
                    <span className="font-mono text-slate-700 tabular-nums">
                      {count} <span className="text-slate-500 text-xs">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx === 1 || idx === 2 ? 'bg-[#C8102E]' : 'bg-slate-800'}`}
                      style={{ width: `${Math.min(pct * 1.8, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="pt-3 mt-3 border-t border-slate-100 text-xs font-medium text-slate-600">
          {((agePercentages[0] || 0) + (agePercentages[1] || 0) + (agePercentages[2] || 0)).toFixed(1)}% karyawan berusia ≤ 30 tahun.
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 font-heading">
                Komposisi Masa Kerja
              </h3>
              <span className="text-[11px] font-mono text-slate-500">{activePeriodLabel}</span>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-500">
              Rata-rata {avgTenureDisplay}th
            </span>
          </div>

          <div className="space-y-2 pt-2.5">
            {TENURE_LABELS.map((lbl, idx) => {
              const count = tenureCounts[idx];
              const pct = totalHeadcount > 0 ? Number(((count / totalHeadcount) * 100).toFixed(1)) : 0;
              const color = TENURE_COLORS[idx];
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-slate-800 font-medium">{lbl}</span>
                    <span className="font-mono text-slate-700 tabular-nums">
                      {count} <span className="text-slate-500 text-xs">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="pt-3 mt-3 border-t border-slate-100 text-xs font-medium text-slate-600">
          {totalHeadcount > 0 ? ((tenureOver3Count / totalHeadcount) * 100).toFixed(1) : '0.0'}% telah mengabdi &gt; 3 tahun.
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 font-heading">
                Piramida Jabatan
              </h3>
              <span className="text-[11px] font-mono text-slate-500">{activePeriodLabel}</span>
            </div>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>

          <div className="pt-2">
            <Chart
              key={`level-${selectedScope}-${selectedYear}-${selectedMonth}-${filterKey}-${totalHeadcount}`}
              options={levelFunnelOptions}
              series={levelSeries}
              type="bar"
              height={420}
            />
          </div>
        </div>
        <div className="pt-3 border-t border-slate-100 text-xs font-medium text-slate-600 flex items-center justify-between">
          <span>Struktur Organisasi</span>
          <span className="font-mono font-bold text-slate-900 text-sm">
            {apiDemo?.leaderToStaffRatio || apiDemo?.leaderStaffRatio || '1:0'} Rasio Leader
          </span>
        </div>
      </div>
    </div>
  );
};
