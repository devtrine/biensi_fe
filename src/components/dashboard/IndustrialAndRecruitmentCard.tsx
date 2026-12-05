import React from 'react';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import { getSpAvailableYears } from '../../lib/dashboardMetrics';
import type { MainDashboardResponse } from '../../types/dashboard';

interface IndustrialAndRecruitmentCardProps {
  dashboardData?: MainDashboardResponse | null;
  selectedYear: string;
  selectedScope: 'corporate' | 'hq' | 'store';
  spYearFilter: string;
  onSpYearFilterChange?: (val: string) => void;
  canViewDisciplinary: boolean;
  canViewIndustrialRelation: boolean;
  canViewRecruitment: boolean;
  fullWidth: boolean;
}

export const IndustrialAndRecruitmentCard: React.FC<IndustrialAndRecruitmentCardProps> = ({
  dashboardData,
  selectedYear,
  selectedScope,
  spYearFilter,
  onSpYearFilterChange,
  canViewDisciplinary,
  canViewIndustrialRelation,
  canViewRecruitment,
  fullWidth,
}) => {
  const apiSp = dashboardData?.industrialAndSp;

  const rightRow4CardTitle =
    canViewDisciplinary && canViewIndustrialRelation
      ? 'Hubungan Industrial & Surat Peringatan (SP)'
      : canViewDisciplinary
        ? 'Surat Peringatan (SP)'
        : canViewIndustrialRelation
          ? 'Hubungan Industrial & Sengketa'
          : 'Rekrutmen & KPI Completion';

  const spAvailableYears = getSpAvailableYears(dashboardData, selectedYear);

  const storeSpCount = apiSp?.storeSp?.total || 0;
  const hqSpCount = apiSp?.hqSp?.total || 0;
  const spScopeObj =
    selectedScope === 'hq'
      ? apiSp?.hqSp
      : selectedScope === 'store'
        ? apiSp?.storeSp
        : apiSp?.corporateSp;

  const totalSpCount =
    selectedScope === 'hq'
      ? hqSpCount
      : selectedScope === 'store'
        ? storeSpCount
        : (apiSp?.totalSpIssued ?? storeSpCount + hqSpCount);

  const spAktifCount =
    spScopeObj?.spAktif ??
    ((apiSp?.storeSp?.spAktif ?? apiSp?.storeSp?.tataTertib ?? 0) +
      (apiSp?.hqSp?.spAktif ?? apiSp?.hqSp?.tataTertib ?? 0));
  const spNonAktifCount =
    spScopeObj?.spNonAktif ??
    ((apiSp?.storeSp?.spNonAktif ?? apiSp?.storeSp?.nonTataTertib ?? 0) +
      (apiSp?.hqSp?.spNonAktif ?? apiSp?.hqSp?.nonTataTertib ?? 0));

  const disputeScopeObj =
    selectedScope === 'hq'
      ? apiSp?.disputes?.hq
      : selectedScope === 'store'
        ? apiSp?.disputes?.store
        : apiSp?.disputes?.corporate;

  const disputesSelesai = disputeScopeObj?.selesai || 0;
  const disputesBipartit = disputeScopeObj?.bipartit || 0;
  const disputesMediasi = disputeScopeObj?.mediasi || 0;
  const disputesTotal = disputeScopeObj?.total || 0;

  const recruitmentFulfilled = dashboardData?.recruitment?.fulfilled ?? 0;
  const recruitmentTarget = dashboardData?.recruitment?.target ?? 0;
  const recruitmentPct =
    recruitmentTarget > 0 ? ((recruitmentFulfilled / recruitmentTarget) * 100).toFixed(1) : '0.0';

  const kpiCompleted = dashboardData?.kpi?.completed ?? 0;
  const kpiTotal = dashboardData?.kpi?.total ?? 0;
  const kpiPct = kpiTotal > 0 ? ((kpiCompleted / kpiTotal) * 100).toFixed(1) : '0.0';

  const avgTimeToHire =
    dashboardData?.recruitment?.avgTimeToHire != null
      ? `${dashboardData.recruitment.avgTimeToHire} Hari`
      : '-';
  const costPerHire =
    dashboardData?.recruitment?.costPerHire != null
      ? `Rp ${dashboardData.recruitment.costPerHire.toLocaleString()}`
      : '-';

  return (
    <div
      className={`${fullWidth ? 'lg:col-span-12' : 'lg:col-span-5'} bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[var(--biensi-red)] shrink-0" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
              {rightRow4CardTitle}
            </h3>
          </div>
          {canViewDisciplinary && (
            <div className="flex items-center gap-2">
              {onSpYearFilterChange && (
                <select
                  value={spYearFilter}
                  onChange={(e) => onSpYearFilterChange(e.target.value)}
                  aria-label="Filter Tahun SP"
                  className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 hover:border-slate-300 focus:outline-hidden focus:ring-1 focus:ring-red-500 cursor-pointer"
                >
                  <option value="ALL">Semua Tahun</option>
                  {spAvailableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      Tahun {yr}
                    </option>
                  ))}
                </select>
              )}
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold border border-slate-200/80">
                Total SP: {totalSpCount}
              </span>
            </div>
          )}
        </div>

        {(canViewDisciplinary || canViewIndustrialRelation) && (
          <div
            className={`grid ${canViewDisciplinary && canViewIndustrialRelation ? 'grid-cols-2' : 'grid-cols-1'} gap-3.5 my-3.5`}
          >
            {canViewDisciplinary && (
              <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--biensi-red)] block mb-1.5">
                  Kategori Surat Peringatan
                </span>
                <div className="space-y-1 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 font-sans font-medium">Jumlah SP Aktif</span>
                    <span className="font-bold text-slate-900 text-sm tabular-nums">{spAktifCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 font-sans font-medium">Jumlah SP Non Aktif</span>
                    <span className="font-bold text-slate-900 text-sm tabular-nums">{spNonAktifCount}</span>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 mt-1.5 pt-1.5 border-t border-slate-200/70 block font-medium">
                  Store: {storeSpCount} | HQ: {hqSpCount}
                </span>
              </div>
            )}
            {canViewIndustrialRelation && (
              <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1.5">
                    Status Sengketa ({disputesTotal})
                  </span>
                  <div className="text-base font-mono font-bold text-slate-900">
                    {disputesSelesai} Selesai • {disputesBipartit} Bipartit
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 mt-1.5 pt-1.5 border-t border-slate-200/70 block font-medium">
                  {disputesMediasi} Mediasi Disnaker
                </span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3 mt-4 text-sm">
          {canViewRecruitment && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-slate-700 font-medium">Fulfillment Rekrutmen {selectedYear}:</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {recruitmentFulfilled.toLocaleString()} / {recruitmentTarget.toLocaleString()} ({recruitmentPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--biensi-dark)]"
                  style={{ width: `${Math.min(Number(recruitmentPct), 100)}%` }}
                />
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5 pt-0.5">
              <span className="text-slate-700 font-medium">KPI Dashboard Completion {selectedYear}:</span>
              <span className="font-mono font-bold text-[var(--biensi-red)] tabular-nums flex items-center gap-1.5">
                {kpiCompleted} / {kpiTotal} Posisi ({kpiPct}%)
                <CheckCircle2 className="w-4 h-4 text-[var(--biensi-red)] inline" />
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--biensi-red)]"
                style={{ width: `${Math.min(Number(kpiPct), 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {canViewRecruitment && (
        <div className="pt-3.5 mt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>
            Avg Time to Hire: <strong className="text-slate-800 font-mono">{avgTimeToHire}</strong>{' '}
            {avgTimeToHire !== '-' ? '(< 21 Hari)' : ''}
          </span>
          <span>
            Cost/Hire: <strong className="text-slate-800 font-mono">{costPerHire}</strong>
          </span>
        </div>
      )}
    </div>
  );
};
