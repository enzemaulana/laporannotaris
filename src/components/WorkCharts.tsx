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
import { CATEGORIES, INDONESIAN_MONTHS } from '../constants/office';
import type { Partner, WorkItem } from '../types/models';
import { sumCompletedDebtors, sumDebtors } from '../utils/metrics';

interface CategoryChartProps {
  items: WorkItem[];
  title?: string;
}

export function CategoryCompletionChart({
  items,
  title = 'Grafik Pekerjaan — Total Debitur vs Sudah Selesai (9 Kategori)',
}: CategoryChartProps) {
  const data = CATEGORIES.map((cat) => {
    const groupItems = items.filter((i) => i.categoryKey === cat.key);
    return {
      name: cat.shortLabel.replace('PPAT ', 'PPAT\n').replace('PT Perorangan', 'PT Perorg.'),
      label: cat.label,
      Total: sumDebtors(groupItems),
      Selesai: sumCompletedDebtors(groupItems),
    };
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">Perbandingan total berkas masuk dan yang sudah selesai</p>
        </div>
      </div>
      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#475569' }}
              interval={0}
              angle={-15}
              textAnchor="end"
              height={46}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ''}
            />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
            <Bar dataKey="Total" name="Total Debitur" fill="#1E3A5F" radius={[4, 4, 0, 0]} maxBarSize={30} />
            <Bar dataKey="Selesai" name="Sudah Selesai" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={30} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface MonthlyTrendChartProps {
  items: WorkItem[];
  year: number | 'ALL';
}

export function MonthlyTrendChart({ items, year }: MonthlyTrendChartProps) {
  const data = INDONESIAN_MONTHS.map((m) => {
    const monthItems = items.filter(
      (i) => (year === 'ALL' || i.reportYear === year) && i.reportMonth === m.value,
    );
    return {
      month: m.short,
      fullLabel: year === 'ALL' ? m.label : `${m.label} ${year}`,
      Masuk: sumDebtors(monthItems),
      Selesai: sumCompletedDebtors(monthItems),
    };
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">
          Tren Pekerjaan Bulanan {year === 'ALL' ? '(Semua Tahun)' : `Tahun ${year}`}
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">Jumlah debitur masuk dan selesai per bulan</p>
      </div>
      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: '#475569' }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''}
            />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
            <Bar dataKey="Masuk" name="Total Masuk" fill="#64748B" radius={[4, 4, 0, 0]} maxBarSize={26} />
            <Bar dataKey="Selesai" name="Sudah Selesai" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface PartnerChartProps {
  items: WorkItem[];
  partners: Partner[];
  title: string;
}

export function PartnerDistributionChart({ items, partners, title }: PartnerChartProps) {
  const data = partners.map((p) => {
    const pItems = items.filter((i) => i.partnerId === p.id);
    const shortName = p.projectName || p.companyName.replace(/^PT\.\s*/i, '');
    return {
      name: shortName.length > 22 ? `${shortName.slice(0, 20)}…` : shortName,
      fullName: p.projectName ? `${p.companyName} (${p.projectName})` : p.companyName,
      Total: sumDebtors(pItems),
      Selesai: sumCompletedDebtors(pItems),
    };
  });

  if (partners.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">Perbandingan jumlah debitur &amp; selesai per perusahaan/cabang</p>
      </div>
      <div style={{ height: Math.max(220, partners.length * 42) }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 12, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
            <YAxis
              type="category"
              dataKey="name"
              width={145}
              tick={{ fontSize: 11, fill: '#334155' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="Total" name="Jumlah Debitur" fill="#1E3A5F" radius={[0, 4, 4, 0]} barSize={14} />
            <Bar dataKey="Selesai" name="Sudah Selesai" fill="#0F766E" radius={[0, 4, 4, 0]} barSize={14} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
