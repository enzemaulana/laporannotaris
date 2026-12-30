import { INDONESIAN_MONTHS, REPORT_YEARS } from '../constants/office';

interface PeriodFilterBarProps {
  year: number | 'ALL';
  month: number | 'ALL';
  onYearChange: (year: number | 'ALL') => void;
  onMonthChange: (month: number | 'ALL') => void;
  onReset?: () => void;
}

export function PeriodFilterBar({
  year,
  month,
  onYearChange,
  onMonthChange,
  onReset,
}: PeriodFilterBarProps) {
  const selectCls =
    'px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] tabular-nums cursor-pointer';

  return (
    <div className="no-print flex flex-wrap items-center gap-2.5">
      <select
        aria-label="Filter bulan"
        value={month === 'ALL' ? 'ALL' : String(month)}
        onChange={(e) => onMonthChange(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
        className={selectCls}
      >
        <option value="ALL">Semua Bulan</option>
        {INDONESIAN_MONTHS.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter tahun"
        value={year === 'ALL' ? 'ALL' : String(year)}
        onChange={(e) => onYearChange(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
        className={selectCls}
      >
        <option value="ALL">Semua Tahun (2020–2060)</option>
        {REPORT_YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>

      {onReset && (year !== 'ALL' || month !== 'ALL') && (
        <button
          type="button"
          onClick={onReset}
          className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 bg-white rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          Tampilkan Semua
        </button>
      )}
    </div>
  );
}
