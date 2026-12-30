import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, FileJson, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryCompletionChart } from '../components/WorkCharts';
import {
  CATEGORIES,
  INDONESIAN_MONTHS,
  MAX_REPORT_YEAR,
  MIN_REPORT_YEAR,
  PARTNER_GROUP_LABELS,
  REPORT_YEARS,
  STATUS_MAP,
} from '../constants/office';
import type { OfficeSettings, Partner, PartnerGroup, RecapMode, WorkItem } from '../types/models';
import {
  formatDateID,
  formatDateLongID,
  getCurrentYearMonth,
  getDaysInRange,
  getMonthLabel,
  getTodayISO,
  getWeekBounds,
  shiftDateDays,
} from '../utils/dates';
import { exportBackupJson, exportWorkItemsToCsv } from '../utils/export';
import {
  getDebtorCount,
  isBatchDebtorCategory,
  sumActiveDebtors,
  sumCompletedDebtors,
  sumDebtors,
} from '../utils/metrics';

interface RecapPageProps {
  workItems: WorkItem[];
  partners: Partner[];
  settings: OfficeSettings;
  isAdmin: boolean;
}

export function RecapPage({ workItems, partners, settings, isAdmin }: RecapPageProps) {
  const current = getCurrentYearMonth();
  const [mode, setMode] = useState<RecapMode>('BULANAN');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [selectedWeekAnchor, setSelectedWeekAnchor] = useState<string>(getTodayISO());
  const [selectedMonth, setSelectedMonth] = useState<number>(current.month);
  const [selectedYear, setSelectedYear] = useState<number>(current.year);

  const weekBounds = useMemo(() => getWeekBounds(selectedWeekAnchor), [selectedWeekAnchor]);

  const { filteredItems, periodLabel, periodShortFile, trendData, trendTitle } = useMemo(() => {
    if (mode === 'HARIAN') {
      const items = workItems.filter((i) => i.receivedDate === selectedDate);
      return {
        filteredItems: items,
        periodLabel: `Harian — ${formatDateLongID(selectedDate)}`,
        periodShortFile: `harian-${selectedDate}`,
        trendData: [],
        trendTitle: '',
      };
    }

    if (mode === 'MINGGUAN') {
      const items = workItems.filter(
        (i) => i.receivedDate >= weekBounds.start && i.receivedDate <= weekBounds.end,
      );
      const days = getDaysInRange(weekBounds.start, weekBounds.end);
      const tData = days.map((d) => {
        const dayItems = items.filter((i) => i.receivedDate === d);
        return {
          name: formatDateID(d).replace(` ${weekBounds.start.slice(0, 4)}`, ''),
          Masuk: sumDebtors(dayItems),
          Selesai: sumCompletedDebtors(dayItems),
        };
      });
      return {
        filteredItems: items,
        periodLabel: `Mingguan — ${formatDateID(weekBounds.start)} s/d ${formatDateID(weekBounds.end)}`,
        periodShortFile: `mingguan-${weekBounds.start}_sd_${weekBounds.end}`,
        trendData: tData,
        trendTitle: 'Tren Harian dalam Minggu Terpilih',
      };
    }

    if (mode === 'BULANAN') {
      const items = workItems.filter(
        (i) => i.reportYear === selectedYear && i.reportMonth === selectedMonth,
      );
      const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
      const padM = String(selectedMonth).padStart(2, '0');
      const tData = Array.from({ length: lastDay }, (_, idx) => {
        const dayNum = idx + 1;
        const iso = `${selectedYear}-${padM}-${String(dayNum).padStart(2, '0')}`;
        const dayItems = items.filter((i) => i.receivedDate === iso);
        return {
          name: String(dayNum),
          Masuk: sumDebtors(dayItems),
          Selesai: sumCompletedDebtors(dayItems),
        };
      });
      return {
        filteredItems: items,
        periodLabel: `Bulanan — ${getMonthLabel(selectedMonth)} ${selectedYear}`,
        periodShortFile: `bulanan-${selectedYear}-${padM}`,
        trendData: tData,
        trendTitle: `Tren Harian Bulan ${getMonthLabel(selectedMonth)} ${selectedYear}`,
      };
    }

    // TAHUNAN
    const items = workItems.filter((i) => i.reportYear === selectedYear);
    const tData = INDONESIAN_MONTHS.map((m) => {
      const mItems = items.filter((i) => i.reportMonth === m.value);
      return {
        name: m.short,
        Masuk: sumDebtors(mItems),
        Selesai: sumCompletedDebtors(mItems),
      };
    });
    return {
      filteredItems: items,
      periodLabel: `Tahunan — Tahun ${selectedYear}`,
      periodShortFile: `tahunan-${selectedYear}`,
      trendData: tData,
      trendTitle: `Tren Bulanan Tahun ${selectedYear}`,
    };
  }, [mode, workItems, selectedDate, weekBounds, selectedMonth, selectedYear]);

  const totalCount = sumDebtors(filteredItems);
  const doneCount = sumCompletedDebtors(filteredItems);
  const inProgressCount = sumActiveDebtors(filteredItems);
  const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const partnerGroups: PartnerGroup[] = ['BTN_CONVEN', 'BSN_SYARIAH', 'FIDUSIA'];

  const handleExportCsv = () => {
    exportWorkItemsToCsv(filteredItems, partners, {
      title: `Rekap Laporan Kerja (${mode})`,
      periodLabel,
      filename: `rekap-${periodShortFile}.csv`,
      includeCategorySummary: true,
      includePartnerSummary: true,
    });
  };

  const handleBackupJson = () => {
    exportBackupJson(workItems, partners, `backup-notaris-ppat-${getTodayISO()}.json`);
  };

  const modes: { key: RecapMode; label: string }[] = [
    { key: 'HARIAN', label: 'Harian' },
    { key: 'MINGGUAN', label: 'Mingguan' },
    { key: 'BULANAN', label: 'Bulanan' },
    { key: 'TAHUNAN', label: 'Tahunan' },
  ];

  const selectCls =
    'px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 tabular-nums cursor-pointer';

  return (
    <div className="space-y-6 print-full">
      {/* Print letterhead (visible only on print/PDF) */}
      <div className="print-only hidden border-b-2 border-slate-900 pb-3 mb-4">
        <h1 className="text-xl font-bold text-slate-900">{settings.officeName}</h1>
        <p className="text-xs text-slate-700">
          {settings.officeSubtitle}
          {settings.city ? ` · ${settings.city}` : ''}
          {settings.address ? ` · ${settings.address}` : ''}
          {settings.phone ? ` · Telp: ${settings.phone}` : ''}
        </p>
        <p className="text-sm font-semibold text-slate-900 mt-2">Rekap Laporan: {periodLabel}</p>
      </div>

      {/* Header */}
      <div className="no-print flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Rekap &amp; Ekspor Laporan</h1>
          <p className="text-sm text-slate-600 mt-1">
            Rekap harian, mingguan, bulanan, dan tahunan (2020–2060) lengkap dengan grafik dan ekspor
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Excel (.csv)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / PDF
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={handleBackupJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <FileJson className="w-3.5 h-3.5" />
              Backup JSON
            </button>
          )}
        </div>
      </div>

      {/* Segmented mode switcher & date picker */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {modes.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === m.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'HARIAN' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Hari sebelumnya"
                onClick={() => setSelectedDate(shiftDateDays(selectedDate, -1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                min={`${MIN_REPORT_YEAR}-01-01`}
                max={`${MAX_REPORT_YEAR}-12-31`}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={selectCls}
              />
              <button
                type="button"
                aria-label="Hari berikutnya"
                onClick={() => setSelectedDate(shiftDateDays(selectedDate, 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {mode === 'MINGGUAN' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Minggu sebelumnya"
                onClick={() => setSelectedWeekAnchor(shiftDateDays(selectedWeekAnchor, -7))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                min={`${MIN_REPORT_YEAR}-01-01`}
                max={`${MAX_REPORT_YEAR}-12-31`}
                value={selectedWeekAnchor}
                onChange={(e) => setSelectedWeekAnchor(e.target.value)}
                className={selectCls}
              />
              <button
                type="button"
                aria-label="Minggu berikutnya"
                onClick={() => setSelectedWeekAnchor(shiftDateDays(selectedWeekAnchor, 7))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-600 tabular-nums ml-1">
                {formatDateID(weekBounds.start)} – {formatDateID(weekBounds.end)}
              </span>
            </div>
          )}

          {mode === 'BULANAN' && (
            <>
              <select
                aria-label="Pilih bulan"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className={selectCls}
              >
                {INDONESIAN_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Pilih tahun"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className={selectCls}
              >
                {REPORT_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </>
          )}

          {mode === 'TAHUNAN' && (
            <select
              aria-label="Pilih tahun"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className={selectCls}
            >
              {REPORT_YEARS.map((y) => (
                <option key={y} value={y}>
                  Tahun {y}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Period KPI summary */}
      <div>
        <p className="text-xs font-medium text-slate-500 mb-2">{periodLabel}</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Total Debitur / Berkas</p>
            <p className="text-3xl font-bold text-slate-900 tabular-nums mt-1.5">{totalCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Sudah Selesai</p>
            <p className="text-3xl font-bold text-emerald-700 tabular-nums mt-1.5">{doneCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Dalam Proses / Tertunda</p>
            <p className="text-3xl font-bold text-amber-700 tabular-nums mt-1.5">{inProgressCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Persentase Selesai</p>
            <p className="text-3xl font-bold text-[#1E3A5F] tabular-nums mt-1.5">{completionPct}%</p>
          </div>
        </div>
      </div>

      {/* Recap charts */}
      <div className={`grid grid-cols-1 ${trendData.length > 0 ? 'xl:grid-cols-2' : ''} gap-4`}>
        <CategoryCompletionChart items={filteredItems} title={`Grafik 9 Kategori — ${periodLabel}`} />

        {trendData.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900">{trendTitle}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Jumlah berkas masuk dan selesai</p>
            </div>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                  <Bar dataKey="Masuk" name="Total Masuk" fill="#1E3A5F" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="Selesai" name="Sudah Selesai" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Breakdown Table: 9 Categories */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Rekap 9 Kategori ({periodLabel})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Divisi</th>
                <th className="py-2.5 px-4">Kategori Pekerjaan</th>
                <th className="py-2.5 px-4 text-right">Jumlah Debitur</th>
                <th className="py-2.5 px-4 text-right">Sudah Selesai</th>
                <th className="py-2.5 px-4 text-right">Belum Selesai</th>
                <th className="py-2.5 px-4 text-right">Progres</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CATEGORIES.map((cat) => {
                const cItems = filteredItems.filter((i) => i.categoryKey === cat.key);
                const cTotal = sumDebtors(cItems);
                const cDone = sumCompletedDebtors(cItems);
                const cOpen = sumActiveDebtors(cItems);
                const pct = cTotal > 0 ? Math.round((cDone / cTotal) * 100) : 0;
                return (
                  <tr key={cat.key}>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-500">{cat.division}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{cat.label}</td>
                    <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{cTotal}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-emerald-700 tabular-nums">{cDone}</td>
                    <td className="py-2.5 px-4 text-right text-amber-700 tabular-nums">{cOpen}</td>
                    <td className="py-2.5 px-4 text-right text-slate-600 tabular-nums">{pct}%</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-50 font-semibold border-t border-slate-200">
                <td className="py-2.5 px-4" colSpan={2}>
                  Total Keseluruhan
                </td>
                <td className="py-2.5 px-4 text-right tabular-nums">{totalCount}</td>
                <td className="py-2.5 px-4 text-right text-emerald-700 tabular-nums">{doneCount}</td>
                <td className="py-2.5 px-4 text-right text-amber-700 tabular-nums">{inProgressCount}</td>
                <td className="py-2.5 px-4 text-right tabular-nums">{completionPct}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Breakdown Table: Partners (BTN Conven, BSN Syariah, Fidusia) */}
      {partners.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Rekap per Perusahaan (BTN Conven &amp; BSN Syariah) &amp; Cabang Fidusia (FIF)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Kelompok</th>
                  <th className="py-2.5 px-4">Perusahaan / Cabang</th>
                  <th className="py-2.5 px-4">Perumahan</th>
                  <th className="py-2.5 px-4 text-right">Jumlah Debitur</th>
                  <th className="py-2.5 px-4 text-right">Sudah Selesai</th>
                  <th className="py-2.5 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partnerGroups.flatMap((grp) =>
                  partners
                    .filter((p) => p.group === grp)
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((p) => {
                      const pItems = filteredItems.filter((i) => i.partnerId === p.id);
                      const pTotal = sumDebtors(pItems);
                      const pDone = sumCompletedDebtors(pItems);
                      return (
                        <tr key={p.id}>
                          <td className="py-2.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                            {PARTNER_GROUP_LABELS[grp]}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">{p.companyName}</td>
                          <td className="py-2.5 px-4 text-slate-600">{p.projectName || '—'}</td>
                          <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{pTotal}</td>
                          <td className="py-2.5 px-4 text-right font-semibold text-emerald-700 tabular-nums">
                            {pDone}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 max-w-xs">{p.notes || '—'}</td>
                        </tr>
                      );
                    }),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed items table on the selected period */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Rincian Berkas Masuk ({filteredItems.length})
          </h2>
        </div>
        {filteredItems.length === 0 ? (
          <p className="py-10 px-6 text-center text-sm text-slate-500">
            Tidak ada data pekerjaan pada periode {periodLabel}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-10">No</th>
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Kategori</th>
                  <th className="py-2.5 px-4">Nama Debitur / Badan</th>
                  <th className="py-2.5 px-4">Jenis Pekerjaan</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-4 text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateID(item.receivedDate)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {CATEGORIES.find((c) => c.key === item.categoryKey)?.label ?? item.categoryKey}
                      {item.partnerName && (
                        <p className="text-[11px] text-slate-500">{item.partnerName}</p>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      {isBatchDebtorCategory(item.categoryKey) ? (
                        <p className="font-medium text-slate-900 tabular-nums">
                          Jumlah Debitur: {getDebtorCount(item)}
                        </p>
                      ) : (
                        <>
                          {item.entityName && (
                            <p className="font-semibold text-slate-900">{item.entityName}</p>
                          )}
                          <p className={item.entityName ? 'text-xs text-slate-600' : 'font-medium text-slate-900'}>
                            {item.clientName}
                          </p>
                        </>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">{item.serviceType}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-md whitespace-nowrap ${
                          STATUS_MAP[item.status].bgClass
                        } ${STATUS_MAP[item.status].textClass}`}
                      >
                        {STATUS_MAP[item.status].label}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 max-w-xs">{item.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
