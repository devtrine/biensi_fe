import React, { useMemo } from 'react';
import { usePersistedState } from '../../hooks/use-persisted-state';
import { dashboardMetricsCatalog } from '../../data/dashboardMetricsData';
import {
  Search,
  Download,
  CheckCircle2,
  Clock,
  Info,
  AlertTriangle
} from 'lucide-react';
import {
  getSpAvailableYears,
  resolveDashboardMetrics,
} from '../../lib/dashboardMetrics';
import { clearSessionAndRedirect, isTokenExpired } from '../../lib/session';
import type { MainDashboardResponse } from '../../types/dashboard';

interface ExecutiveMetricsTableProps {
  selectedYear: string;
  selectedScope: 'corporate' | 'hq' | 'store';
  dashboardData?: MainDashboardResponse | null;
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
    compliance?: boolean;
    canExport?: boolean;
  };
}

const METRICS_CATEGORIES = [
  'Semua',
  'Employee Demografi',
  'Employee Level',
  'Employment Type',
  'Employee Productivity',
  'Attendance Dashboard',
  'Recruitment Dashboard',
  'KPI Dashboard Completion',
  'Industrial Relation',
];

function getRequiredModuleForMetric(m: { no: number | string; category: string }): string {
  if (m.no === 3) return 'productivity';
  if (m.no === 5) return 'turnover';
  if (m.no === 25) return 'compliance';
  if (m.no === 26) return 'industrialRelation';
  if (m.no === 27) return 'disciplinary';
  if (m.category === 'Employee Productivity') return 'productivity';
  if (m.category === 'Attendance Dashboard') return 'attendance';
  if (m.category === 'Recruitment Dashboard') return 'recruitment';
  if (m.category === 'Industrial Relation') return 'industrialRelation';
  if (m.category === 'KPI Dashboard Completion') return 'dashboard';
  return 'employees';
}

export const ExecutiveMetricsTable: React.FC<ExecutiveMetricsTableProps> = ({
  selectedYear,
  selectedScope,
  dashboardData,
  spYearFilter = 'ALL',
  onSpYearFilterChange,
  permissions,
}) => {
  const [searchQuery, setSearchQuery] = usePersistedState<string>(
    'biensi:filter:metricsTable:search',
    '',
    (v): v is string => typeof v === 'string'
  );
  const [selectedCategory, setSelectedCategory] = usePersistedState<string>(
    'biensi:filter:metricsTable:category',
    'Semua',
    (v): v is string => typeof v === 'string'
  );

  const computedMetrics = useMemo(
    () =>
      resolveDashboardMetrics(
        dashboardMetricsCatalog,
        dashboardData,
        selectedYear,
        selectedScope,
        spYearFilter
      ),
    [dashboardData, selectedYear, selectedScope, spYearFilter]
  );

  const spAvailableYears = useMemo(
    () => getSpAvailableYears(dashboardData, selectedYear),
    [dashboardData, selectedYear]
  );

  const canExportCsv = permissions?.canExport ?? true;

  const permittedMetrics = useMemo(() => {
    return computedMetrics.filter((m) => {
      const mod = getRequiredModuleForMetric(m);
      if (mod === 'dashboard') return true;
      const permVal = permissions?.[mod as keyof typeof permissions];
      return permVal ?? true;
    });
  }, [computedMetrics, permissions]);

  const visibleCategories = useMemo(() => {
    return [
      'Semua',
      ...METRICS_CATEGORIES.slice(1).filter((cat) =>
        permittedMetrics.some((m) => m.category === cat)
      ),
    ];
  }, [permittedMetrics]);

  const effectiveCategory = visibleCategories.includes(selectedCategory)
    ? selectedCategory
    : 'Semua';

  const filteredMetrics = permittedMetrics
    .filter((m) => {
      const matchesCategory = effectiveCategory === 'Semua' || m.category === effectiveCategory;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        m.name.toLowerCase().includes(q) ||
        m.formulae.toLowerCase().includes(q) ||
        m.target.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => parseFloat(String(a.no)) - parseFloat(String(b.no)));

  const handleExportCSV = () => {
    if (!canExportCsv) return;
    if (isTokenExpired(localStorage.getItem('token'))) {
      clearSessionAndRedirect('expired');
      return;
    }
    const headers = ['No', 'Kategori', 'Nama Metrik', 'Formula', 'Target', 'Total Corporate', 'HQ', 'Store', 'Status'];
    const rows = filteredMetrics.map((m) => [
      m.no,
      `"${m.category}"`,
      `"${m.name}"`,
      `"${m.formulae}"`,
      `"${m.target}"`,
      `"${String(m.formattedCorporate || '').replace(/\n/g, ' | ')}"`,
      `"${String(m.formattedHQ || '').replace(/\n/g, ' | ')}"`,
      `"${String(m.formattedStore || '').replace(/\n/g, ' | ')}"`,
      `"${m.statusLabel || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'HR_EXECUTIVE_DASHBOARD.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-bold text-slate-900 tracking-tight font-heading">
              Matriks Metrik KPI
            </h3>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Daftar lengkap seluruh metrik HR, formula baku, target, dan realisasi aktual per Total Corporate, HQ, dan Jaringan Store.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari metrik, formula, target..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-red-500 w-56 sm:w-64"
            />
          </div>

          {canExportCsv && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium transition-colors shadow-2xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Ekspor CSV</span>
            </button>
          )}
        </div>
      </div>

      <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 overflow-x-auto">
        <div className="flex items-center gap-1.5 text-sm whitespace-nowrap">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1.5">
            KATEGORI:
          </span>
          {visibleCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${effectiveCategory === cat
                ? 'bg-slate-900 text-white font-semibold shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f8fafc] text-slate-700 uppercase text-xs font-bold tracking-wider border-b border-slate-200">
            <tr>
              {/* <th className="py-3.5 px-3 font-mono font-bold w-12 text-center">NO</th> */}
              <th className="py-3.5 px-4 font-bold min-w-[200px]">NAMA METRIK</th>
              <th className="py-3.5 px-3 font-bold min-w-[140px]">KATEGORI</th>
              <th className="py-3.5 px-3 font-bold min-w-[180px]">FORMULA</th>
              <th className="py-3.5 px-3 font-bold min-w-[130px]">TARGET</th>
              <th
                className={`py-3.5 px-3 font-bold min-w-[160px] ${selectedScope === 'corporate' ? 'bg-slate-200/60 text-slate-900 font-extrabold' : ''
                  }`}
              >
                TOTAL CORPORATE
              </th>
              <th
                className={`py-3.5 px-3 font-bold min-w-[150px] ${selectedScope === 'hq' ? 'bg-slate-200/60 text-slate-900 font-extrabold' : ''
                  }`}
              >
                HQ (KANTOR PUSAT)
              </th>
              <th
                className={`py-3.5 px-3 font-bold min-w-[150px] ${selectedScope === 'store' ? 'bg-slate-200/60 text-slate-900 font-extrabold' : ''
                  }`}
              >
                STORE (RITEL)
              </th>
              <th className="py-3.5 px-3 font-bold min-w-[120px] text-center">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredMetrics.map((metric) => (
              <tr
                key={metric.no}
                className="hover:bg-slate-50/80 transition-colors group"
              >
                {/* <td className="py-3 px-3 font-mono font-bold text-slate-600 text-center tabular-nums">
                  {metric.no}
                </td> */}

                <td className="py-3 px-4">
                  <div className={`font-semibold text-sm ${String(metric.no).startsWith('24.') ? 'pl-4 text-slate-700 font-medium' : 'text-slate-900'}`}>
                    {metric.name}
                  </div>
                  {metric.no === 27 && onSpYearFilterChange && (
                    <div className="mt-1.5">
                      <select
                        value={spYearFilter}
                        onChange={(e) => onSpYearFilterChange(e.target.value)}
                        aria-label="Filter Tahun SP Matriks"
                        className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200 hover:border-slate-300 focus:outline-hidden focus:ring-1 focus:ring-red-500 cursor-pointer"
                      >
                        <option value="ALL">Semua Tahun</option>
                        {spAvailableYears.map((yr) => (
                          <option key={yr} value={String(yr)}>
                            Tahun {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {metric.criticalQuest && (
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#C8102E] bg-red-50 px-2 py-0.5 rounded border border-red-200 mt-1">
                      {metric.criticalQuest}
                    </span>
                  )}
                </td>

                <td className="py-3 px-3">
                  <span className="px-2.5 py-1 rounded text-xs font-medium bg-slate-100 text-slate-700 tracking-wide">
                    {metric.category}
                  </span>
                </td>

                <td className="py-3 px-3 text-slate-700 font-mono text-xs leading-relaxed whitespace-pre-line">
                  {metric.formulae}
                </td>

                <td className="py-3 px-3">
                  <span className="font-mono text-xs font-semibold text-slate-800">
                    {metric.target}
                  </span>
                </td>

                <td
                  className={`py-3 px-3 font-mono font-semibold text-slate-900 tabular-nums whitespace-pre-line leading-relaxed ${selectedScope === 'corporate' ? 'bg-blue-50/40 font-bold text-blue-900' : ''
                    }`}
                >
                  {metric.formattedCorporate}
                </td>

                <td
                  className={`py-3 px-3 font-mono text-slate-800 tabular-nums whitespace-pre-line leading-relaxed ${selectedScope === 'hq' ? 'bg-blue-50/40 font-bold text-blue-900' : ''
                    }`}
                >
                  {metric.formattedHQ}
                </td>

                <td
                  className={`py-3 px-3 font-mono text-slate-800 tabular-nums whitespace-pre-line leading-relaxed ${selectedScope === 'store' ? 'bg-blue-50/40 font-bold text-blue-900' : ''
                    }`}
                >
                  {metric.formattedStore}
                </td>

                <td className="py-3 px-3 text-center">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold ${metric.status === 'optimal'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : metric.status === 'normal'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : metric.status === 'alert'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                  >
                    {metric.status === 'optimal' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : metric.status === 'normal' ? (
                      <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                    ) : metric.status === 'alert' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    ) : (
                      <Info className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span>{metric.statusLabel || 'Tercapai'}</span>
                  </span>
                </td>
              </tr>
            ))}

            {filteredMetrics.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-400 text-sm">
                  Tidak ada metrik yang cocok dengan filter pencarian &ldquo;{searchQuery}&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-slate-600 font-mono">
        <div>
          {/* Menampilkan <span className="font-bold text-slate-800 tabular-nums">{filteredMetrics.length}</span> dari <span className="font-bold text-slate-800 tabular-nums">{dashboardMetricsCatalog.length}</span> metrik baku */}
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-emerald-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Kepatuhan Standar ISO/Kemnaker 100%
          </span>
          <span className="text-slate-400">•</span>
          <span>Tahun Fiskal {selectedYear}</span>
        </div>
      </div>
    </div>
  );
};
