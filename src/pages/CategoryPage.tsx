import { useMemo, useState } from 'react';
import {
  Building2,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { PeriodFilterBar } from '../components/PeriodFilterBar';
import { PartnerDistributionChart } from '../components/WorkCharts';
import { CATEGORY_MAP, STATUS_MAP, WORK_STATUSES } from '../constants/office';
import type { CategoryKey, Partner, WorkItem, WorkStatus } from '../types/models';
import { filterByPeriod, formatDateID, getMonthLabel } from '../utils/dates';
import { exportWorkItemsToCsv } from '../utils/export';
import { getDebtorCount, sumActiveDebtors, sumCompletedDebtors, sumDebtors } from '../utils/metrics';

interface CategoryPageProps {
  categoryKey: CategoryKey;
  workItems: WorkItem[];
  partners: Partner[];
  year: number | 'ALL';
  month: number | 'ALL';
  isAdmin: boolean;
  seedingPartners: boolean;
  onYearChange: (y: number | 'ALL') => void;
  onMonthChange: (m: number | 'ALL') => void;
  onAddNew: (categoryKey: CategoryKey, partnerId?: string) => void;
  onEditItem: (item: WorkItem) => void;
  onDeleteItem: (item: WorkItem) => void;
  onQuickStatus: (item: WorkItem, newStatus: WorkStatus) => Promise<void>;
  onEditPartnerNotes: (partner: Partner) => void;
  onSeedPartners: () => Promise<void>;
}

export function CategoryPage({
  categoryKey,
  workItems,
  partners,
  year,
  month,
  isAdmin,
  seedingPartners,
  onYearChange,
  onMonthChange,
  onAddNew,
  onEditItem,
  onDeleteItem,
  onQuickStatus,
  onEditPartnerNotes,
  onSeedPartners,
}: CategoryPageProps) {
  const meta = CATEGORY_MAP[categoryKey];
  const isFidusia = categoryKey === 'FIDUSIA';
  const isBatchCategory = meta.hasPartners;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<WorkStatus | 'ALL'>('ALL');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('ALL');

  // Category items within chosen month & year
  const categoryItemsInPeriod = useMemo(() => {
    const byCat = workItems.filter((i) => i.categoryKey === categoryKey);
    return filterByPeriod(byCat, year, month);
  }, [workItems, categoryKey, year, month]);

  const groupPartners = useMemo(() => {
    if (!meta.hasPartners || !meta.partnerGroup) return [];
    return partners
      .filter((p) => p.group === meta.partnerGroup)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [meta.hasPartners, meta.partnerGroup, partners]);

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categoryItemsInPeriod.filter((item) => {
      if (meta.hasPartners && selectedPartnerId !== 'ALL' && item.partnerId !== selectedPartnerId) {
        return false;
      }
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.clientName.toLowerCase().includes(q) ||
        item.entityName.toLowerCase().includes(q) ||
        item.serviceType.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        item.partnerName.toLowerCase().includes(q) ||
        item.projectName.toLowerCase().includes(q) ||
        item.deedNumber.toLowerCase().includes(q) ||
        item.unitBlock.toLowerCase().includes(q) ||
        item.recordNumber.toLowerCase().includes(q) ||
        String(getDebtorCount(item)).includes(q)
      );
    });
  }, [categoryItemsInPeriod, meta.hasPartners, selectedPartnerId, statusFilter, searchQuery]);

  const totalCategory = sumDebtors(categoryItemsInPeriod);
  const doneCategory = sumCompletedDebtors(categoryItemsInPeriod);
  const activeCategory = sumActiveDebtors(categoryItemsInPeriod);

  const periodLabel =
    year === 'ALL' && month === 'ALL'
      ? 'Semua Periode (2020–2060)'
      : month === 'ALL'
        ? `Tahun ${year}`
        : `${getMonthLabel(month)} ${year === 'ALL' ? '(Semua Tahun)' : year}`;

  const handleExport = () => {
    exportWorkItemsToCsv(displayedItems, groupPartners, {
      title: `Laporan ${meta.label}`,
      periodLabel,
      filename: `laporan-${categoryKey.toLowerCase()}-${year}-${month}.csv`,
      includePartnerSummary: meta.hasPartners,
    });
  };

  return (
    <div className="space-y-6 print-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Divisi {meta.division}</p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">{meta.label}</h1>
          <p className="text-sm text-slate-600 mt-1">
            {meta.description} · {periodLabel}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={() => onAddNew(categoryKey, selectedPartnerId === 'ALL' ? undefined : selectedPartnerId)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {isBatchCategory
              ? `Tambah Rekap ${isFidusia ? 'Cabang' : 'Perusahaan'}`
              : `Tambah ${meta.usesEntityName ? 'Badan' : 'Debitur'}`}
          </button>
        </div>
      </div>

      {/* Category KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Jumlah Semua Debitur {meta.label}
          </p>
          <p className="text-3xl font-bold text-slate-900 tabular-nums mt-2">{totalCategory}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {meta.label} Sudah Selesai
          </p>
          <p className="text-3xl font-bold text-emerald-700 tabular-nums mt-2">{doneCategory}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Masih Proses / Tertunda</p>
          <p className="text-3xl font-bold text-amber-700 tabular-nums mt-2">{activeCategory}</p>
        </div>
      </div>

      {/* Partner breakdown section for BTN Conven, BSN Syariah, and Fidusia */}
      {meta.hasPartners && (
        <section className="space-y-4">
          {groupPartners.length === 0 ? (
            <div className="bg-white border border-amber-300 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Daftar {meta.key === 'FIDUSIA' ? 'Cabang FIF' : 'Perusahaan'} Masih Kosong
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isAdmin
                      ? 'Klik tombol di samping untuk memuat daftar mitra default.'
                      : 'Hubungi Admin untuk menginisialisasi daftar perusahaan/cabang.'}
                  </p>
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  disabled={seedingPartners}
                  onClick={onSeedPartners}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {seedingPartners ? 'Menambahkan...' : 'Inisialisasi Mitra Default'}
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {meta.key === 'FIDUSIA'
                        ? 'Jumlah Debitur & Keterangan per Cabang FIF'
                        : `Jumlah Debitur & Keterangan per Perusahaan (${meta.label})`}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Klik baris untuk memfilter daftar debitur di bawah
                    </p>
                  </div>
                  {selectedPartnerId !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setSelectedPartnerId('ALL')}
                      className="no-print text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
                    >
                      Tampilkan Semua {meta.key === 'FIDUSIA' ? 'Cabang' : 'Perusahaan'}
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-4 w-10">No</th>
                        <th className="py-2.5 px-4">
                          {meta.key === 'FIDUSIA' ? 'Cabang' : 'Nama Perusahaan'}
                        </th>
                        {meta.key !== 'FIDUSIA' && <th className="py-2.5 px-4">Perumahan</th>}
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Jumlah Debitur</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Sudah Selesai</th>
                        <th className="py-2.5 px-4">Keterangan</th>
                        <th className="no-print py-2.5 px-4 text-right w-24">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {groupPartners.map((p, idx) => {
                        const pItems = categoryItemsInPeriod.filter((i) => i.partnerId === p.id);
                        const pTotalDebtors = sumDebtors(pItems);
                        const pDone = sumCompletedDebtors(pItems);
                        const isSelected = selectedPartnerId === p.id;
                        return (
                          <tr
                            key={p.id}
                            onClick={() => setSelectedPartnerId(isSelected ? 'ALL' : p.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#1E3A5F]/5' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="py-3 px-4 text-slate-500 tabular-nums">{idx + 1}</td>
                            <td className="py-3 px-4 font-medium text-slate-900">
                              {p.companyName}
                              {!p.isActive && <span className="ml-2 text-xs text-slate-400">(nonaktif)</span>}
                            </td>
                            {meta.key !== 'FIDUSIA' && (
                              <td className="py-3 px-4 text-slate-600">{p.projectName || '—'}</td>
                            )}
                            <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                              {pTotalDebtors}
                            </td>
                            <td className="py-3 px-4 text-right font-semibold text-emerald-700 tabular-nums">
                              {pDone}
                            </td>
                            <td className="py-3 px-4 text-slate-600 max-w-xs">
                              {p.notes ? (
                                <span className="line-clamp-2">{p.notes}</span>
                              ) : (
                                <span className="text-slate-400">Belum ada keterangan</span>
                              )}
                            </td>
                            <td
                              className="no-print py-3 px-4 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => onEditPartnerNotes(p)}
                                className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
                              >
                                Ubah Ket.
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <PartnerDistributionChart
                items={categoryItemsInPeriod}
                partners={groupPartners}
                title={`Grafik ${meta.label} — Jumlah Debitur & Selesai`}
              />
            </>
          )}
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBatchCategory
                  ? isFidusia
                    ? 'Cari cabang FIF, jenis pekerjaan, keterangan...'
                    : 'Cari nama perusahaan, perumahan, jenis pekerjaan, keterangan...'
                  : meta.usesEntityName
                    ? 'Cari nama badan, debitur, keterangan...'
                    : 'Cari nama debitur, jenis pekerjaan, keterangan...'
              }
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          <select
            aria-label="Filter status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as WorkStatus | 'ALL')}
            className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 cursor-pointer"
          >
            <option value="ALL">Semua Status</option>
            {WORK_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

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

      {/* Main Work Items Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Daftar Pekerjaan {meta.label}
            {selectedPartnerId !== 'ALL' && (
              <span className="font-normal text-slate-500">
                {' '}· {groupPartners.find((p) => p.id === selectedPartnerId)?.companyName ?? ''}
              </span>
            )}
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Menampilkan {sumDebtors(displayedItems)} dari {totalCategory} debitur ({displayedItems.length} baris)
          </span>
        </div>

        {displayedItems.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-slate-800">Belum ada data pada tampilan ini</p>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Tambahkan laporan debitur/pekerjaan baru atau ubah filter bulan/tahun di atas.
            </p>
            <button
              type="button"
              onClick={() => onAddNew(categoryKey, selectedPartnerId === 'ALL' ? undefined : selectedPartnerId)}
              className="no-print inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Data Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-10">No</th>
                  {meta.usesEntityName && <th className="py-2.5 px-4 min-w-[180px]">Nama Badan</th>}
                  {meta.hasPartners && (
                    <th className="py-2.5 px-4 min-w-[180px]">
                      {isFidusia ? 'Cabang FIF' : 'Perusahaan / Perumahan'}
                    </th>
                  )}
                  {isBatchCategory ? (
                    <th className="py-2.5 px-4 text-right whitespace-nowrap min-w-[130px]">Jumlah Debitur</th>
                  ) : (
                    <th className="py-2.5 px-4 min-w-[170px]">
                      {meta.usesEntityName ? 'Debitur / Penghadap' : 'Nama Debitur'}
                    </th>
                  )}
                  <th className="py-2.5 px-4 min-w-[150px]">Jenis Pekerjaan</th>
                  <th className="py-2.5 px-4 min-w-[200px]">Keterangan</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Tanggal Masuk</th>
                  <th className="py-2.5 px-4 min-w-[155px]">Status</th>
                  <th className="no-print py-2.5 px-4 text-right w-24">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedItems.map((item, idx) => {
                  const statusMeta = STATUS_MAP[item.status];
                  const lockedForStaff = !isAdmin && statusMeta.isTerminal;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors align-top">
                      <td className="py-3 px-4 text-slate-500 tabular-nums">{idx + 1}</td>
                      {meta.usesEntityName && (
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {item.entityName || '—'}
                          {item.deedNumber && (
                            <p className="text-[11px] font-normal text-slate-500 mt-0.5 tabular-nums">
                              Akta: {item.deedNumber}
                            </p>
                          )}
                        </td>
                      )}
                      {meta.hasPartners && (
                        <td className="py-3 px-4">
                          <p className="text-slate-900 font-medium">{item.partnerName || '—'}</p>
                          {item.projectName && (
                            <p className="text-[11px] text-slate-500 mt-0.5">{item.projectName}</p>
                          )}
                          {isBatchCategory && (item.unitBlock || item.recordNumber) && (
                            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {[item.unitBlock, item.recordNumber].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </td>
                      )}
                      {isBatchCategory ? (
                        <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                          {getDebtorCount(item)}
                        </td>
                      ) : (
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{item.clientName}</p>
                          {(item.unitBlock || item.recordNumber) && (
                            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {[item.unitBlock, item.recordNumber].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-4 text-slate-700">
                        {item.serviceType}
                        {!meta.usesEntityName && item.deedNumber && (
                          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            Akta: {item.deedNumber}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs">
                        {item.notes ? (
                          <p className="line-clamp-3 leading-relaxed">{item.notes}</p>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {item.attachmentUrl && (
                          <a
                            href={item.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="no-print inline-flex items-center gap-1 text-[11px] text-[#1E3A5F] hover:underline mt-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Lampiran
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateID(item.receivedDate)}
                        {item.status === 'SELESAI' && item.completedDate && (
                          <p className="text-[11px] text-emerald-700 mt-0.5">
                            Selesai: {formatDateID(item.completedDate)}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="print-only hidden text-xs font-medium">{statusMeta.label}</span>
                        <select
                          aria-label={`Ubah status ${item.clientName}`}
                          value={item.status}
                          disabled={lockedForStaff}
                          onChange={(e) => onQuickStatus(item, e.target.value as WorkStatus)}
                          className={`no-print w-full px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${statusMeta.bgClass} ${statusMeta.textClass}`}
                        >
                          {WORK_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="no-print py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditItem(item)}
                            title={lockedForStaff ? 'Lihat detail' : 'Edit data'}
                            aria-label="Edit data"
                            className="p-1.5 text-slate-500 hover:text-[#1E3A5F] hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item)}
                              title="Hapus data"
                              aria-label="Hapus data"
                              className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
