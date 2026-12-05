import React from 'react';
import { ArrowUpRight, ArrowDownRight, CheckCircle2 } from 'lucide-react';
import {
  resolveProductionMetrics,
  resolveProductivityMetrics,
} from '../../lib/productivity';
import type { MainDashboardResponse } from '../../types/dashboard';

interface ExecutiveHeroMetricsProps {
  selectedYear: string;
  selectedScope: 'corporate' | 'hq' | 'store';
  dashboardData?: MainDashboardResponse | null;
  permissions?: {
    employees?: boolean;
    productivity?: boolean;
  };
}

export const ExecutiveHeroMetrics: React.FC<ExecutiveHeroMetricsProps> = ({
  selectedYear,
  selectedScope,
  dashboardData,
  permissions,
}) => {
  const showHeadcount = permissions?.employees ?? true;
  const showProductivity = permissions?.productivity ?? true;
  const visibleCardCount = (showHeadcount ? 1 : 0) + (showProductivity ? 2 : 0);
  if (visibleCardCount === 0) return null;

  const gridColsClass =
    visibleCardCount === 1
      ? 'grid-cols-1'
      : visibleCardCount === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-3';
  const apiDemo = dashboardData?.summary?.demographics;
  const apiProd = dashboardData?.summary?.productivity;

  const hqCount = apiDemo?.hqHeadcount || 0;
  const storeCount = apiDemo?.storeHeadcount || 0;
  const totalCount = apiDemo?.totalHeadcount || 0;

  const displayHeadcount =
    selectedScope === 'hq'
      ? hqCount
      : selectedScope === 'store'
        ? storeCount
        : totalCount;

  const headcountDiffPct = apiDemo?.headcountGrowth != null ? Number(apiDemo.headcountGrowth).toFixed(1) : '-';

  const resolvedProd = resolveProductivityMetrics(dashboardData, selectedScope);
  const prod = resolveProductionMetrics(dashboardData);

  const labourCostRatioDisplay = resolvedProd.active.labourCostRatioPct.toFixed(2);

  const revenuePerFteDisplay = resolvedProd.active.revenuePerFte > 0
    ? `Rp ${(resolvedProd.active.revenuePerFte / 1000000).toFixed(2)}`
    : 'Rp 0';

  const totalSalesMiliar = resolvedProd.active.totalSales > 0
    ? `Rp ${(resolvedProd.active.totalSales / 1000000000).toFixed(1)}M`
    : 'Rp 0';

  const salesRatioSub = `(${resolvedProd.active.labourCostRatioPct.toFixed(1)}%)`;

  const payrollMultiplierDisplay = `${resolvedProd.active.payrollMultiplier.toFixed(2)}x`;

  const salesGrowthDisplay = resolvedProd.active.salesGrowth != null
    ? `${resolvedProd.active.salesGrowth >= 0 ? '+' : ''}${resolvedProd.active.salesGrowth.toFixed(1)}%`
    : '0.0%';

  const isStoreScope = selectedScope === 'store';
  const showProductionOutputHeadline = !isStoreScope && prod.hasProductionData && prod.productionHeadcount > 0;

  const supplyChainRatio = prod.ratioText;
  const supplyChainRatioDecimal = `(${prod.ratioDecimal.toFixed(2)})`;
  const isTargetAchieved = prod.isTargetAchieved;
  const supplyChainTargetStatus = isStoreScope
    ? 'Non-Supply Chain'
    : (isTargetAchieved ? 'Target Tercapai' : 'Target Evaluasi');

  const supplyChainEfficiencyText = apiProd?.cmtEfficiency != null
    ? `vs tahun lalu: ${apiProd.cmtEfficiency >= 0 ? '+' : ''}${apiProd.cmtEfficiency}% Efisiensi Supply Chain`
    : isStoreScope
      ? 'Jaringan Toko Ritel Non-Supply Chain'
      : showProductionOutputHeadline
        ? `Ratio SC: ${prod.ratioDecimal.toFixed(2)} (Target ≤ ${prod.targetDecimal})${prod.outputPerTotalEmployee > 0 ? ` • ${prod.outputPerTotalEmployee.toLocaleString('id-ID')} / Total HC` : ''}`
        : isTargetAchieved
          ? `vs target: ≤ ${prod.targetDecimal} (As per Budget)`
          : `vs target: > ${prod.targetDecimal} (Evaluasi)`;

  const supplyChainFteDisplay = `${prod.productionHeadcount} FTE`;
  const productionQtyDisplay = prod.hasProductionData
    ? `${prod.productionQty.toLocaleString('id-ID')} Unit`
    : 'Belum diinput';

  const hqPct = totalCount > 0 ? ((hqCount / totalCount) * 100).toFixed(1) : '0';
  const storePct = totalCount > 0 ? ((storeCount / totalCount) * 100).toFixed(1) : '0';

  return (
    <div className={`grid ${gridColsClass} gap-4`}>
      {showHeadcount && (
      <div className="bg-[#0f131f] text-white p-5 rounded-2xl border border-slate-800 shadow-sm relative overflow-hidden flex flex-col justify-between group hover:border-slate-700 transition-all">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 rounded-full blur-2xl pointer-events-none" />

        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                TOTAL HEADCOUNT
              </span>
            </div>
            <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-slate-800/80 text-slate-200 border border-slate-700/60 tracking-wider">
              {selectedYear}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white tabular-nums">
              {displayHeadcount.toLocaleString()}
            </span>
            <span className="text-sm text-slate-300 font-mono font-medium">Orang</span>
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-xs">
            {headcountDiffPct !== '-' && Number(headcountDiffPct) <= 0 ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-400 font-mono font-semibold text-sm">
                <ArrowDownRight className="w-4 h-4" />
                {headcountDiffPct}%
              </span>
            ) : headcountDiffPct !== '-' ? (
              <span className="inline-flex items-center gap-0.5 text-amber-400 font-mono font-semibold text-sm">
                <ArrowUpRight className="w-4 h-4" />
                +{headcountDiffPct}%
              </span>
            ) : (
              <span className="text-slate-400 font-mono text-sm">-</span>
            )}
            <span className="text-slate-300 text-xs font-medium">vs tahun sebelumnya (As per Budget)</span>
          </div>
        </div>

        <div className="pt-3.5 mt-4 border-t border-slate-800/80 grid grid-cols-2 gap-2.5">
          <div className="bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-800/50">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider mb-0.5">HQ (KANTOR PUSAT)</span>
            <span className="text-base font-bold font-mono text-white tabular-nums">
              {hqCount.toLocaleString()} <span className="text-xs text-slate-400 font-normal">({hqPct}%)</span>
            </span>
          </div>
          <div className="bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-800/50">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider mb-0.5">STORE (JARINGAN RITEL)</span>
            <span className="text-base font-bold font-mono text-white tabular-nums">
              {storeCount.toLocaleString()} <span className="text-xs text-slate-400 font-normal">({storePct}%)</span>
            </span>
          </div>
        </div>
      </div>
      )}

      {showProductivity && (
      <>
      <div className="bg-[#0f131f] text-white p-5 rounded-2xl border border-slate-800 shadow-sm relative overflow-hidden flex flex-col justify-between group hover:border-slate-700 transition-all">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-600/5 rounded-full blur-2xl pointer-events-none" />

        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                ALL PRODUCTIVITY - SALES
              </span>
            </div>
            <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 tracking-wider">
              Ratio: {labourCostRatioDisplay}%
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white tabular-nums">
              {revenuePerFteDisplay}
            </span>
            <span className="text-sm text-slate-300 font-mono font-medium">Jt / FTE / Bln</span>
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-0.5 text-emerald-400 font-mono font-semibold text-sm">
              <ArrowUpRight className="w-4 h-4" />
              {salesGrowthDisplay}
            </span>
            <span className="text-slate-300 text-xs font-medium">
              vs tahun sebelumnya • Payroll Mult: {payrollMultiplierDisplay}
              {selectedScope === 'corporate' && resolvedProd.totalAllEmployees > 0
                ? ` • Basis: ${resolvedProd.totalAllEmployees.toLocaleString('id-ID')} HC (HO+Store)`
                : ''}
            </span>
          </div>
        </div>

        <div className="pt-3.5 mt-4 border-t border-slate-800/80 grid grid-cols-2 gap-2.5">
          <div className="bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-800/50">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider mb-0.5">% GAJI VS SALES</span>
            <span className="text-base font-bold font-mono text-emerald-400 tabular-nums flex items-center gap-1.5">
              {labourCostRatioDisplay}% <span className="text-xs text-slate-400 font-normal">(&lt; 10%)</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 inline shrink-0" />
            </span>
          </div>
          <div className="bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-800/50">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider mb-0.5">TOTAL SALES</span>
            <span className="text-base font-bold font-mono text-white tabular-nums">
              {totalSalesMiliar} <span className="text-xs text-emerald-400 font-normal">{salesRatioSub}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#0f131f] text-white p-5 rounded-2xl border border-slate-800 shadow-sm relative overflow-hidden flex flex-col justify-between group hover:border-slate-700 transition-all">
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/5 rounded-full blur-2xl pointer-events-none" />

        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                PRODUCTIVITY - SUPPLY CHAIN
              </span>
            </div>
            <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-purple-950/60 text-purple-300 border border-purple-800/40 tracking-wider">
              {showProductionOutputHeadline ? supplyChainRatio : `Target ${prod.targetDecimal}`}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            {showProductionOutputHeadline ? (
              <>
                <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white tabular-nums">
                  {prod.outputPerProductionEmployee.toLocaleString('id-ID')}
                </span>
                <span className="text-sm text-purple-300 font-mono font-medium">Unit / FTE SC</span>
              </>
            ) : (
              <>
                <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white tabular-nums">
                  {supplyChainRatio}
                </span>
                <span className="text-sm text-purple-300 font-mono font-medium">{supplyChainRatioDecimal}</span>
              </>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-xs">
            <span className={`inline-flex items-center gap-0.5 font-mono font-semibold text-sm ${isTargetAchieved ? 'text-emerald-400' : isStoreScope ? 'text-slate-400' : 'text-amber-400'}`}>
              <CheckCircle2 className="w-4 h-4" />
              {supplyChainTargetStatus}
            </span>
            <span className="text-slate-300 text-xs font-medium">{supplyChainEfficiencyText}</span>
          </div>
        </div>

        <div className="pt-3.5 mt-4 border-t border-slate-800/80 grid grid-cols-2 gap-2.5">
          <div className="bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-800/50">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider mb-0.5">TENAGA KERJA SUPPLY CHAIN</span>
            <span className="text-base font-bold font-mono text-white tabular-nums">
              {supplyChainFteDisplay}
            </span>
          </div>
          <div className="bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-800/50">
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider mb-0.5">REALISASI PRODUKSI</span>
            <span className={`text-base font-bold font-mono tabular-nums ${prod.hasProductionData ? 'text-purple-300' : 'text-slate-400'}`}>
              {productionQtyDisplay}
            </span>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
