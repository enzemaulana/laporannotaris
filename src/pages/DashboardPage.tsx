import { ArrowRight, Building2, Download, Plus, Printer } from 'lucide-react';
import { PeriodFilterBar } from '../components/PeriodFilterBar';
import { CategoryCompletionChart, MonthlyTrendChart, PartnerDistributionChart } from '../components/WorkCharts';
import { CATEGORIES, PARTNER_GROUP_LABELS } from '../constants/office';
import type { CategoryKey, NavPage, Partner, PartnerGroup, WorkItem } from '../types/models';
import { filterByPeriod, getMonthLabel } from '../utils/dates';
import { exportWorkItemsToCsv } from '../utils/export';
import { sumActiveDebtors, sumCompletedDebtors, sumDebtors } from '../utils/metrics';

interface DashboardPageProps {
  workItems: WorkItem[];
  partners: Partner[];
  year: number | 'ALL';
  month: number | 'ALL';
  isAdmin: boolean;
  seedingPartners: boolean;
  onYearChange: (y: number | 'ALL') => void;
  onMonthChange: (m: number | 'ALL') => void;
  onNavigate: (page: NavPage) => void;
  onAddNew: (category?: CategoryKey) => void;
  onSeedPartners: () => Promise<void>;
  onEditPartnerNotes: (partner: Partner) => void;
}

export function DashboardPage({
  workItems,
  partners,
  year,
  month,
  isAdmin,
  seedingPartners,
  onYearChange,
  onMonthChange,
  onNavigate,
  onAddNew,
  onSeedPartners,
  onEditPartnerNotes,
}: DashboardPageProps) {
  const filtered = filterByPeriod(workItems, year, month);
  const totalCount = sumDebtors(filtered);
  const completedCount = sumCompletedDebtors(filtered);
  const inProgressCount = sumActiveDebtors(filtered);
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const periodLabel =
    year === 'ALL' && month === 'ALL'
      ? 'Semua Periode (2020–2060)'
      : month === 'ALL'
        ? `Tahun ${year}`
        : `${getMonthLabel(month)} ${year === 'ALL' ? '(Semua Tahun)' : year}`;

  const handleExport = () => {
    exportWorkItemsToCsv(filtered, partners, {
      title: 'Dashboard Rekap Semua Kategori',
      periodLabel,
      filename: `rekap-semua-${year}-${month}.csv`,
      includeCategorySummary: true,
      includePartnerSummary: true,
    });
  };

  const partnerGroups: PartnerGroup[] = ['BTN_CONVEN', 'BSN_SYARIAH', 'FIDUSIA'];

  return (
    <div className="space-y-6 print-full">
      {/* Page header & period bar */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dashboard Laporan Kerja</h1>
          <p className="text-sm text-slate-600 mt-1">
            Ringkasan semua debitur, pekerjaan selesai, dan grafik · {periodLabel}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2.5">
          <PeriodFilterBar
            year={year}
            month={month}
            onYearChange={onYearChange}
            onMonthChange={onMonthChange}
            onReset={() => {
              onYearChange('ALL');
              onMonthChange('ALL');
            }}
          />
        </div>
      </div>

      {/* Action toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAddNew('PPAT_PERORANGAN')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Laporan Baru
          </button>
          <button
            type="button"
            onClick={() => onNavigate('REKAP')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Rekap Harian / Mingguan / Bulanan / Tahunan
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Explicit Admin seed banner if partners collection is empty */}
      {isAdmin && partners.length === 0 && (
        <div className="no-print bg-white border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Data Master Mitra Belum Diinisialisasi</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Muat otomatis 6 PT BTN Conven, 5 PT BSN Syariah, serta FIF Pandeglang &amp; FIF Rangkas ke database Firestore Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seedingPartners}
            onClick={onSeedPartners}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            {seedingPartners ? 'Menambahkan...' : 'Inisialisasi 13 Mitra Default'}
          </button>
        </div>
      )}

      {/* Top 4 KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Jumlah Semua Debitur / Berkas</p>
          <p className="text-3xl font-bold text-slate-900 tabular-nums mt-2">{totalCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Sudah Selesai</p>
          <p className="text-3xl font-bold text-emerald-700 tabular-nums mt-2">{completedCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Masih Proses / Tertunda</p>
          <p className="text-3xl font-bold text-amber-700 tabular-nums mt-2">{inProgressCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Tingkat Penyelesaian</p>
          <p className="text-3xl font-bold text-[#1E3A5F] tabular-nums mt-2">{completionPct}%</p>
        </div>
      </div>

      {/* 9-category completion grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Jumlah Debitur &amp; Pekerjaan Selesai (9 Kategori)
          </h2>
          <span className="text-xs text-slate-500">Klik kategori untuk membuka rincian</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => {
            const catItems = filtered.filter((i) => i.categoryKey === cat.key);
            const catTotal = sumDebtors(catItems);
            const catDone = sumCompletedDebtors(catItems);
            const catOpen = sumActiveDebtors(catItems);
            const pct = catTotal > 0 ? Math.round((catDone / catTotal) * 100) : 0;

            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => onNavigate(cat.key)}
                className="group text-left bg-white border border-slate-200 hover:border-[#1E3A5F]/40 rounded-xl p-4 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">
                      Divisi {cat.division}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{cat.label}</h3>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#1E3A5F] transition-colors shrink-0 mt-1" />
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <div>
                    <span className="text-2xl font-bold text-slate-900 tabular-nums">{catTotal}</span>
                    <span className="text-xs text-slate-500 ml-1.5">debitur</span>
                  </div>
                  <div className="text-right text-xs">
                    <span className="font-semibold text-emerald-700 tabular-nums">{catDone} selesai</span>
                    <span className="text-slate-300 mx-1.5">·</span>
                    <span className="text-slate-600 tabular-nums">{catOpen} proses</span>
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0F766E] rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <CategoryCompletionChart items={filtered} />
        <MonthlyTrendChart items={workItems} year={year} />
      </section>

      {/* Partner breakdown charts + summary tables for BTN Conven, BSN Syariah, and Fidusia */}
      {partners.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Rekap Perusahaan (BTN Conven, BSN Syariah) &amp; Cabang Fidusia (FIF)
          </h2>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {partnerGroups.map((grp) => {
              const grpPartners = partners
                .filter((p) => p.group === grp)
                .sort((a, b) => a.sortOrder - b.sortOrder);
              const grpItems = filtered.filter((i) => i.categoryKey === grp);
              const grpTotal = sumDebtors(grpItems);
              const grpDone = sumCompletedDebtors(grpItems);

              return (
                <div key={grp} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{PARTNER_GROUP_LABELS[grp]}</h3>
                      <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                        {grpTotal} debitur · <span className="text-emerald-700 font-medium">{grpDone} selesai</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(grp)}
                      className="no-print text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Buka
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 flex-1">
                    {grpPartners.map((p) => {
                      const pItems = filtered.filter((i) => i.partnerId === p.id);
                      const pTotal = sumDebtors(pItems);
                      const pDone = sumCompletedDebtors(pItems);
                      return (
                        <div key={p.id} className="px-4 py-3 text-xs hover:bg-slate-50/70 transition-colors">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">{p.companyName}</p>
                              {p.projectName && (
                                <p className="text-slate-500 truncate mt-0.5">{p.projectName}</p>
                              )}
                            </div>
                            <div className="text-right shrink-0 tabular-nums">
                              <span className="font-semibold text-slate-900">{pTotal}</span>
                              <span className="text-slate-400"> deb · </span>
                              <span className="font-medium text-emerald-700">{pDone}</span>
                              <span className="text-slate-400"> sls</span>
                            </div>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <p className="text-slate-500 truncate">
                              {p.notes ? p.notes : 'Belum ada keterangan'}
                            </p>
                            <button
                              type="button"
                              onClick={() => onEditPartnerNotes(p)}
                              className="no-print text-[11px] font-medium text-[#1E3A5F] hover:underline shrink-0 cursor-pointer"
                            >
                              Ubah
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <PartnerDistributionChart
              items={filtered}
              partners={partners.filter((p) => p.group === 'BTN_CONVEN')}
              title="Distribusi Debitur BTN Conven (per PT)"
            />
            <PartnerDistributionChart
              items={filtered}
              partners={partners.filter((p) => p.group === 'BSN_SYARIAH')}
              title="Distribusi Debitur BSN Syariah (per PT)"
            />
          </div>
        </section>
      )}
    </div>
  );
}
