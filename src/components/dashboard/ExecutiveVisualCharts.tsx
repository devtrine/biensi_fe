import React from 'react';
import Chart from 'react-apexcharts';
import {
  Users,
  DollarSign,
  TrendingDown,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Filter,
  RefreshCw,
} from 'lucide-react';
import { MONTH_NAMES_ID, MONTH_SHORT_ID } from '../../lib/months';
import { resolveProductivityMetrics } from '../../lib/productivity';
import { resolveTurnoverMetrics } from '../../lib/turnover';
import type {
  CostBreakdownItem,
  HeadcountTrajectoryItem,
  MainDashboardResponse,
  StoreLeaderboardItem,
} from '../../types/dashboard';
import { DemographicsRowCharts } from './DemographicsRowCharts';
import { AttendanceTrendCard } from './AttendanceTrendCard';
import { IndustrialAndRecruitmentCard } from './IndustrialAndRecruitmentCard';
import { ProductionTrendSection } from './ProductionTrendSection';

interface ExecutiveVisualChartsProps {
  selectedYear: string;
  selectedMonth?: string;
  selectedMonthName?: string;
  selectedScope: 'corporate' | 'hq' | 'store';
  dashboardData?: MainDashboardResponse | null;
  divisionFilter?: string;
  departmentFilter?: string;
  storeTypeFilter?: string;
  regionalFilter?: string;
  isAnyFilterActive?: boolean;
  isFilterLoading?: boolean;
  spYearFilter?: string;
  onSpYearFilterChange?: (val: string) => void;
  permissions?: {
    employees?: boolean;
    productivity?: boolean;
    turnover?: boolean;
    attendance?: boolean;
    disciplinary?: boolean;
    industrialRelation?: boolean;
    recruitment?: boolean;
  };
}

export const ExecutiveVisualCharts: React.FC<ExecutiveVisualChartsProps> = ({
  selectedYear,
  selectedMonth,
  selectedMonthName,
  selectedScope,
  dashboardData,
  divisionFilter,
  departmentFilter,
  storeTypeFilter,
  regionalFilter,
  isAnyFilterActive = false,
  isFilterLoading = false,
  spYearFilter = 'ALL',
  onSpYearFilterChange,
  permissions,
}) => {
  const canViewEmployees = permissions?.employees ?? true;
  const canViewProductivity = permissions?.productivity ?? true;
  const canViewTurnover = permissions?.turnover ?? true;
  const canViewAttendance = permissions?.attendance ?? true;
  const canViewDisciplinary = permissions?.disciplinary ?? true;
  const canViewIndustrialRelation = permissions?.industrialRelation ?? true;
  const canViewRecruitment = permissions?.recruitment ?? true;
  const canViewRightRow4Card = canViewDisciplinary || canViewIndustrialRelation || canViewRecruitment;

  const hasAnyVisualCard =
    canViewEmployees ||
    canViewProductivity ||
    canViewTurnover ||
    canViewAttendance ||
    canViewRightRow4Card;

  const apiDemo = dashboardData?.summary?.demographics;
  const apiProd = dashboardData?.summary?.productivity;
  const periodInfo = dashboardData?.summary?.period;

  const activePeriodYear = periodInfo?.year || Number(selectedYear);
  const activePeriodMonthNum = periodInfo?.month || Number(selectedMonth || 9);
  const activePeriodLabel = `${selectedMonthName || MONTH_NAMES_ID[activePeriodMonthNum - 1] || `Bulan ${activePeriodMonthNum}`} ${activePeriodYear}`;

  const dynamicStoreHeadcount = apiDemo?.storeHeadcount || 0;
  const dynamicHqHeadcount = apiDemo?.hqHeadcount || 0;
  const totalHeadcount = apiDemo?.totalHeadcount || 0;

  const filterKey = [
    divisionFilter || '',
    departmentFilter || '',
    storeTypeFilter || '',
    regionalFilter || '',
  ].join('|');

  const activeFilterChips = [
    divisionFilter ? `Divisi: ${divisionFilter.split('(')[0].trim()}` : null,
    departmentFilter ? `Dept: ${departmentFilter.split('(')[0].trim()}` : null,
    storeTypeFilter ? `Tipe: ${storeTypeFilter}` : null,
    regionalFilter ? `Area: ${regionalFilter.split('(')[0].trim()}` : null,
  ].filter(Boolean) as string[];

  const hasHqFilterOnly = Boolean((divisionFilter || departmentFilter) && !storeTypeFilter && !regionalFilter);
  const hasStoreFilterActive = Boolean(storeTypeFilter || regionalFilter);

  const rawTrajectory: HeadcountTrajectoryItem[] =
    dashboardData?.headcountTrajectory ||
    dashboardData?.summary?.headcountTrajectory ||
    apiDemo?.headcountTrajectory ||
    [];

  const trajectoryItems: HeadcountTrajectoryItem[] =
    Array.isArray(rawTrajectory) && rawTrajectory.length > 0
      ? [...rawTrajectory].sort((a, b) => Number(a.year) - Number(b.year))
      : [
          { year: activePeriodYear - 2, month: activePeriodMonthNum, store: 0, hq: 0, total: 0 },
          { year: activePeriodYear - 1, month: activePeriodMonthNum, store: 0, hq: 0, total: 0 },
          {
            year: activePeriodYear,
            month: activePeriodMonthNum,
            store: dynamicStoreHeadcount,
            hq: dynamicHqHeadcount,
            total: totalHeadcount,
          },
        ];

  const minTrajectoryYear = trajectoryItems[0]?.year || activePeriodYear - 2;
  const maxTrajectoryYear = trajectoryItems[trajectoryItems.length - 1]?.year || activePeriodYear;
  const trajectoryTitle =
    minTrajectoryYear === maxTrajectoryYear
      ? `Trajektori Headcount (${minTrajectoryYear})`
      : `Trajektori Headcount (${minTrajectoryYear} – ${maxTrajectoryYear})`;

  const headcountCategories = trajectoryItems.map((item) => {
    const isCurrent = Number(item.year) === Number(activePeriodYear);
    const mLabel = MONTH_SHORT_ID[Number(item.month) - 1] || `Bln ${item.month}`;
    return isCurrent ? `${item.year} (${mLabel} Aktif)` : `${item.year} (${mLabel})`;
  });

  const headcountChartOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'bar',
      stacked: true,
      height: 280,
      toolbar: { show: false },
      fontFamily: "'Geist', sans-serif",
    },
    colors: ['#0F172A', '#C8102E'],
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '45%',
        borderRadius: 4,
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => `${val}`,
      style: {
        fontSize: '12px',
        fontFamily: "'Geist Mono', monospace",
        colors: ['#FFFFFF'],
      },
    },
    xaxis: {
      categories: headcountCategories,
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
        formatter: (val) => `${val}`,
        style: {
          colors: '#64748B',
          fontSize: '12px',
          fontFamily: "'Geist Mono', monospace",
        },
      },
    },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '12px',
      fontFamily: "'Geist', sans-serif",
      labels: { colors: '#475569' },
    },
    tooltip: { theme: 'dark' },
  };

  const headcountSeries = [
    { name: 'Store Network', data: trajectoryItems.map((item) => Number(item.store || 0)) },
    { name: 'Head Office (HQ)', data: trajectoryItems.map((item) => Number(item.hq || 0)) },
  ];

  let displayCostItems: CostBreakdownItem[] =
    apiProd?.costByDivision && Array.isArray(apiProd.costByDivision) ? apiProd.costByDivision : [];

  if (divisionFilter && !divisionFilter.includes('Semua')) {
    const cleanDiv = divisionFilter.split('(')[0].trim().toUpperCase();
    const deptsOfDiv = (apiProd?.costByDepartment || []).filter(
      (d) => (d.parentDivision || '').toUpperCase() === cleanDiv
    );
    if (deptsOfDiv.length > 0) {
      displayCostItems = deptsOfDiv;
    } else {
      displayCostItems = displayCostItems.filter(
        (d) => (d.name || d.division || '').toUpperCase() === cleanDiv
      );
    }
  }

  if (departmentFilter && !departmentFilter.includes('Semua')) {
    const cleanDept = departmentFilter.split('(')[0].trim().toUpperCase();
    displayCostItems = (apiProd?.costByDepartment || []).filter(
      (d) => (d.name || '').toUpperCase() === cleanDept
    );
  }

  const labourCategories = displayCostItems.map((d) => d.name || d.division || 'Uncategorized');
  const labourBudgetSeries = displayCostItems.map((d) =>
    Number(((d.budgetCost ?? d.budget ?? 0) / 1000000000).toFixed(2))
  );
  const labourActualSeries = displayCostItems.map((d) =>
    Number(((d.actualCost ?? d.actual ?? 0) / 1000000000).toFixed(2))
  );

  const labourCostChartOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'bar',
      height: 280,
      toolbar: { show: false },
      fontFamily: "'Geist', sans-serif",
    },
    colors: ['#64748B', '#C8102E'],
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '50%',
        borderRadius: 4,
      },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: labourCategories,
      labels: {
        style: {
          colors: '#64748B',
          fontSize: '12px',
          fontWeight: 600,
        },
      },
    },
    yaxis: {
      title: {
        text: 'Miliar Rupiah (Rp)',
        style: { color: '#64748B', fontSize: '12px' },
      },
      labels: {
        formatter: (val) => `Rp ${val.toFixed(1)}M`,
        style: {
          colors: '#64748B',
          fontSize: '12px',
          fontFamily: "'Geist Mono', monospace",
        },
      },
    },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '12px',
      labels: { colors: '#475569' },
    },
    tooltip: {
      theme: 'dark',
      y: {
        // [FIX] 3 desimal agar presisi sesuai rekap HR
        formatter: (val) => (val != null ? `Rp ${val.toFixed(3)} Miliar` : ''),
      },
    },
  };

  const budgetSource: string | undefined =
    dashboardData?.summary?.scopeBreakdown?.[selectedScope]?.budgetBreakdown?.source;

  const labourCostSeries = [
    { name: budgetSource ? `Budget (${budgetSource})` : 'Budget Bulanan', data: labourBudgetSeries },
    { name: 'Realisasi Aktual', data: labourActualSeries },
  ];

  const budgetCostTotal = apiProd?.totalBudgetCost || 0;
  const actualCostTotal = apiProd?.totalActualCost || 0;
  const isOverBudget = budgetCostTotal > 0 && actualCostTotal > budgetCostTotal;
  const varianceNum =
    budgetCostTotal > 0 ? ((actualCostTotal - budgetCostTotal) / budgetCostTotal) * 100 : 0;
  const variancePct = `${varianceNum > 0 ? '+' : ''}${varianceNum.toFixed(1)}`;
  // [FIX] 3 desimal agar presisi sesuai rekap HR
  const totalBudgetDisplay = `Rp ${(budgetCostTotal / 1000000000).toFixed(3)} Miliar`;
  const totalRunrateDisplay = `Rp ${(actualCostTotal / 1000000000).toFixed(3)} Miliar`;
  const diffCost = budgetCostTotal - actualCostTotal;
  const savingDisplay =
    diffCost >= 0
      ? `(Hemat Rp ${(diffCost / 1000000).toFixed(0)}Jt)`
      : `(Lebih Rp ${(Math.abs(diffCost) / 1000000).toFixed(0)}Jt)`;

  const rawLeaderboard: StoreLeaderboardItem[] =
    dashboardData?.storePerformance?.storeLeaderboard || [];
  const filteredLeaderboard = rawLeaderboard.filter((s) => {
    if (regionalFilter && !regionalFilter.includes('Semua')) {
      const isBarat = regionalFilter.toLowerCase().includes('barat');
      const isTimur = regionalFilter.toLowerCase().includes('timur');
      const reg = String(s.region || '').toUpperCase();
      if (isBarat && !reg.includes('BARAT')) return false;
      if (isTimur && !reg.includes('TIMUR')) return false;
    }
    if (storeTypeFilter && !storeTypeFilter.includes('Semua')) {
      const sType = String(s.storeType || '').toUpperCase();
      const sName = String(s.storeName || '').toUpperCase();
      const fType = storeTypeFilter.toLowerCase();
      if (fType.includes('family') && !sType.includes('FAMILY') && sType !== 'FS' && !sName.startsWith('FS')) return false;
      if (fType.includes('showroom') && !sType.includes('SHOWROOM') && !sType.includes('MALL') && !sName.startsWith('SHOWROOM')) return false;
      if (fType.includes('counter') && !sType.includes('COUNTER') && !sType.includes('YDS') && !sType.includes('DEPT') && !sName.startsWith('COUNTER')) return false;
    }
    return true;
  });

  const topStores = (hasStoreFilterActive ? filteredLeaderboard : rawLeaderboard).slice(0, 7);
  const salesMonths = topStores.map((s) =>
    s.storeName.replace('FAMILY STORE', 'FS').replace('SHOWROOM', 'SR').slice(0, 16)
  );
  const salesMiliarData = topStores.map((s) => Number(((s.netSales || 0) / 1000000000).toFixed(2)));
  const payrollRatioData = topStores.map((s) => parseFloat(s.labourCostRatio || '0'));

  const salesProductivityOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'line',
      height: 270,
      toolbar: { show: false },
      fontFamily: "'Geist', sans-serif",
    },
    colors: ['#0F172A', '#16A34A'],
    stroke: {
      width: [0, 3],
      curve: 'smooth',
    },
    plotOptions: {
      bar: {
        columnWidth: '40%',
        borderRadius: 4,
      },
    },
    xaxis: {
      categories: salesMonths,
      labels: {
        style: { colors: '#64748B', fontSize: '12px' },
      },
    },
    yaxis: [
      {
        title: {
          text: 'Net Sales (Miliar Rp)',
          style: { color: '#0F172A', fontSize: '12px' },
        },
        labels: {
          formatter: (val) => `Rp ${val.toFixed(0)}M`,
          style: { colors: '#0F172A', fontSize: '12px', fontFamily: "'Geist Mono', monospace" },
        },
      },
      {
        opposite: true,
        title: {
          text: '% Labour Cost vs Sales',
          style: { color: '#16A34A', fontSize: '12px' },
        },
        labels: {
          formatter: (val) => `${val.toFixed(1)}%`,
          style: { colors: '#16A34A', fontSize: '12px', fontFamily: "'Geist Mono', monospace" },
        },
      },
    ],
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '12px',
    },
    tooltip: { theme: 'dark' },
  };

  const salesProductivitySeries = [
    {
      name: 'Total Penjualan',
      type: 'column',
      data: salesMiliarData,
    },
    {
      name: '% Gaji vs Sales (Ratio)',
      type: 'line',
      data: payrollRatioData,
    },
  ];

  const {
    turnoverRateDisplay,
    isTurnoverOptimal,
    monthlyTurnoverCount,
    voluntaryPct,
    nonVoluntaryPct,
    reasons: turnoverReasons,
  } = resolveTurnoverMetrics(dashboardData);

  const resolvedProd = resolveProductivityMetrics(dashboardData, selectedScope);
  const netSalesPerFte =
    resolvedProd.active.revenuePerFte > 0
      ? `Rp ${(resolvedProd.active.revenuePerFte / 1000000).toFixed(2)} Jt`
      : 'Rp 0 Jt';
  const salesMultiplier = `${resolvedProd.active.payrollMultiplier.toFixed(2)}x`;
  const ratioNormal = resolvedProd.active.labourCostRatioFormatted;

  const peakSalesTitle =
    resolvedProd.active.totalSales > 0
      ? `Total Sales Rp ${(resolvedProd.active.totalSales / 1000000000).toFixed(1)}M`
      : 'Rp 0';

  if (!hasAnyVisualCard) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200/80 gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight font-heading">
              Visual Analytics Suite
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-red-50 text-[#c8102e] border border-red-200">
              <Calendar className="w-3.5 h-3.5" />
              Demografi: {activePeriodLabel}
            </span>
            {isAnyFilterActive && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                <Filter className="w-3 h-3" />
                {activeFilterChips.join(' • ')}
                {isFilterLoading && <RefreshCw className="w-3 h-3 animate-spin ml-1" />}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-0.5">
            Eksplorasi visual komprehensif
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-600 font-mono">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Optimal (&lt; 3% Turnover / &lt; 10% Ratio)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span>Aktual {selectedYear}</span>
          </span>
        </div>
      </div>

      {(canViewEmployees || canViewProductivity) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canViewEmployees && (
            <div
              className={`${canViewProductivity ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-700" />
                    <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
                      {trajectoryTitle}
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-semibold text-slate-600">
                    Periode: {activePeriodLabel}
                  </span>
                </div>

                <div className="pt-3">
                  <Chart
                    key={`hc-traj-${selectedScope}-${selectedYear}-${selectedMonth}-${filterKey}-${totalHeadcount}`}
                    options={headcountChartOptions}
                    series={headcountSeries}
                    type="bar"
                    height={280}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 pt-3.5 mt-2 border-t border-slate-100 text-center">
                {trajectoryItems.map((item, idx) => {
                  const isCurrent = Number(item.year) === Number(activePeriodYear);
                  const mLabel = MONTH_SHORT_ID[Number(item.month) - 1] || '';
                  let badgeLabel = `${item.year} (${mLabel})`;
                  if (idx === 0) badgeLabel = `${item.year} Basis`;
                  else if (idx === trajectoryItems.length - 1 && isCurrent) badgeLabel = `${item.year} Aktif (${mLabel})`;
                  else if (idx === 1 && trajectoryItems.length >= 3) badgeLabel = `${item.year} Konsolidasi`;

                  return (
                    <div
                      key={`${item.year}-${item.month}`}
                      className={`p-2.5 rounded-xl ${
                        isCurrent ? 'bg-blue-50/60 border border-blue-100' : 'bg-slate-50'
                      }`}
                    >
                      <span
                        className={`text-xs uppercase font-semibold block mb-0.5 ${
                          isCurrent ? 'text-blue-700 font-bold' : 'text-slate-500'
                        }`}
                      >
                        {badgeLabel}
                      </span>
                      <span
                        className={`text-base font-bold font-mono tabular-nums ${
                          isCurrent ? 'text-blue-900' : 'text-slate-900'
                        }`}
                      >
                        {Number(item.total || 0).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {canViewProductivity && (
            <div
              className={`${canViewEmployees ? 'lg:col-span-5' : 'lg:col-span-12'} bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
                        Labour Cost: Budget vs Actual
                      </h3>
                      {budgetSource && (
                        <span className="text-[11px] font-mono text-slate-500">
                          Basis Budget: {budgetSource}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded text-xs font-mono font-bold border shrink-0 ${
                      isOverBudget
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {variancePct}% Variance
                  </span>
                </div>

                <div className="pt-3">
                  {displayCostItems.length > 0 ? (
                    <Chart
                      key={`labour-${selectedScope}-${selectedYear}-${selectedMonth}-${filterKey}-${displayCostItems.length}`}
                      options={labourCostChartOptions}
                      series={labourCostSeries}
                      type="bar"
                      height={280}
                    />
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-xs text-slate-400 font-mono border border-dashed border-slate-200 rounded-xl">
                      Tidak ada data labour cost untuk filter yang dipilih
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 mt-2 border-t border-slate-100 space-y-1 text-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Total Budget ({budgetSource || `Desember ${activePeriodYear - 1}`}):</span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">{totalBudgetDisplay}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-medium">Total Run-rate Aktual:</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {totalRunrateDisplay}{' '}
                    <span className={diffCost >= 0 ? 'text-emerald-600 font-normal' : 'text-rose-600 font-normal'}>
                      {savingDisplay}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {canViewEmployees && (
        <DemographicsRowCharts
          apiDemo={apiDemo}
          selectedScope={selectedScope}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          activePeriodLabel={activePeriodLabel}
          totalHeadcount={totalHeadcount}
          filterKey={filterKey}
        />
      )}

      {(canViewTurnover || canViewAttendance) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canViewTurnover && (
            <div
              className={`${canViewAttendance ? 'lg:col-span-5' : 'lg:col-span-12'} bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-[#C8102E]" />
                    <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
                      Turnover Voluntary vs Nonvoluntary
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded text-xs font-mono font-bold flex items-center gap-1 ${
                      isTurnoverOptimal
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    Target &lt; 3%
                    {isTurnoverOptimal ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 inline" />
                    )}
                  </span>
                </div>

                <div className="my-3.5 p-3.5 bg-slate-50 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                      Turnover Bulanan Aktual
                    </span>
                    <span
                      className={`text-2xl font-black font-mono tabular-nums ${
                        isTurnoverOptimal ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {turnoverRateDisplay}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                      Voluntary vs Nonvoluntary
                    </span>
                    <span className="text-sm font-mono font-bold text-slate-800">
                      {voluntaryPct} Sukarela • {nonVoluntaryPct} Perusahaan
                    </span>
                  </div>
                </div>

                <div className="space-y-2 mt-4 text-sm">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Kategori Alasan PHK / Resign ({monthlyTurnoverCount} Orang)
                  </span>
                  {turnoverReasons.length > 0 ? (
                    turnoverReasons.map((item) => (
                      <div key={item.reason} className="flex items-center justify-between p-2 rounded-lg bg-slate-50/70 gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color || '#64748B' }}
                          />
                          <span className="text-slate-800 font-medium text-sm">{item.reason}</span>
                          {item.voluntaryCount > 0 && item.involuntaryCount > 0 && (
                            <span className="text-[11px] font-mono text-slate-500">
                              ({item.voluntaryCount} Sukarela • {item.involuntaryCount} Perusahaan)
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-slate-900 tabular-nums text-sm shrink-0">
                          {item.count} <span className="text-slate-500 font-normal text-xs">({item.pct}%)</span>
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-center text-xs text-slate-400 font-mono">
                      Belum ada catatan turnover untuk periode ini
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 mt-4 border-t border-slate-100 text-xs text-slate-600 font-medium flex items-center justify-between">
                <span>Formula: Keluar / Avg Headcount × 100%</span>
                <span
                  className={`font-mono font-bold text-sm ${
                    isTurnoverOptimal ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {isTurnoverOptimal ? 'Terkendali' : 'Melebihi Target'}
                </span>
              </div>
            </div>
          )}

          {canViewAttendance && (
            <AttendanceTrendCard
              dashboardData={dashboardData}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              activePeriodMonthNum={activePeriodMonthNum}
              fullWidth={!canViewTurnover}
              isOrgFilterActive={isAnyFilterActive}
            />
          )}
        </div>
      )}

      {(canViewProductivity || canViewRightRow4Card) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canViewProductivity && (
            <div
              className={`${canViewRightRow4Card ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Briefcase className="w-4 h-4 text-slate-700" />
                    <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
                      Produktivitas Penjualan &amp; Rasio Payroll vs Sales ({selectedYear})
                    </h3>
                    {hasHqFilterOnly && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Leaderboard Berbasis Store
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                    {peakSalesTitle}
                  </span>
                </div>

                <div className="pt-3">
                  {topStores.length > 0 ? (
                    <Chart
                      key={`sales-prod-${selectedScope}-${selectedYear}-${selectedMonth}-${filterKey}-${topStores.length}`}
                      options={salesProductivityOptions}
                      series={salesProductivitySeries}
                      type="line"
                      height={270}
                    />
                  ) : (
                    <div className="h-[270px] flex items-center justify-center text-xs text-slate-400 font-mono border border-dashed border-slate-200 rounded-xl">
                      Tidak ada data toko yang sesuai dengan filter yang dipilih
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-3 gap-3">
                <div className="bg-slate-50 p-2.5 rounded-xl text-center">
                  <span className="text-xs text-slate-500 uppercase font-semibold block mb-0.5">Net Sales / HC</span>
                  <span className="text-base font-bold font-mono text-slate-900 tabular-nums">{netSalesPerFte}</span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl text-center">
                  <span className="text-xs text-slate-500 uppercase font-semibold block mb-0.5">Sales Multiplier</span>
                  <span className="text-base font-bold font-mono text-emerald-600 tabular-nums">{salesMultiplier}</span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl text-center">
                  <span className="text-xs text-slate-500 uppercase font-semibold block mb-0.5">Ratio Normal</span>
                  <span className="text-base font-bold font-mono text-slate-900 tabular-nums">{ratioNormal}</span>
                </div>
              </div>
            </div>
          )}

          {canViewRightRow4Card && (
            <IndustrialAndRecruitmentCard
              dashboardData={dashboardData}
              selectedYear={selectedYear}
              selectedScope={selectedScope}
              spYearFilter={spYearFilter}
              onSpYearFilterChange={onSpYearFilterChange}
              canViewDisciplinary={canViewDisciplinary}
              canViewIndustrialRelation={canViewIndustrialRelation}
              canViewRecruitment={canViewRecruitment}
              fullWidth={!canViewProductivity}
            />
          )}
        </div>
      )}

      {canViewProductivity && (
        <ProductionTrendSection
          productionHistory={dashboardData?.productionHistory}
          selectedYear={selectedYear}
          activePeriodYear={activePeriodYear}
          activePeriodMonthNum={activePeriodMonthNum}
          isOrgFilterActive={isAnyFilterActive}
        />
      )}
    </div>
  );
};
