import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { PARTNER_GROUP_LABELS } from '../constants/office';
import type { Partner, PartnerGroup, WorkItem } from '../types/models';
import { sumCompletedDebtors, sumDebtors } from '../utils/metrics';

interface PartnersPageProps {
  partners: Partner[];
  workItems: WorkItem[];
  isAdmin: boolean;
  seeding: boolean;
  onSeedDefaults: () => Promise<void>;
  onCreate: (defaultGroup: PartnerGroup) => void;
  onEdit: (partner: Partner) => void;
  onEditNotes: (partner: Partner) => void;
  onDelete: (partner: Partner) => void;
}

export function PartnersPage({
  partners,
  workItems,
  isAdmin,
  seeding,
  onSeedDefaults,
  onCreate,
  onEdit,
  onEditNotes,
  onDelete,
}: PartnersPageProps) {
  const groups: PartnerGroup[] = ['BTN_CONVEN', 'BSN_SYARIAH', 'FIDUSIA'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Master Mitra &amp; Perusahaan</h1>
          <p className="text-sm text-slate-600 mt-1">
            Kelola daftar perusahaan BTN Conven, BSN Syariah, dan cabang Fidusia FIF beserta keterangannya.
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {seeding ? 'Memuat...' : 'Sinkronkan 13 Mitra Default'}
            </button>
            <button
              type="button"
              onClick={() => onCreate('BTN_CONVEN')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tambah Mitra
            </button>
          </div>
        )}
      </div>

      {groups.map((grp) => {
        const list = partners
          .filter((p) => p.group === grp)
          .sort((a, b) => a.sortOrder - b.sortOrder);

        return (
          <section key={grp} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">{PARTNER_GROUP_LABELS[grp]}</h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {list.length} {grp === 'FIDUSIA' ? 'cabang' : 'perusahaan'} terdaftar
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onCreate(grp)}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer whitespace-nowrap"
                >
                  + Tambah di {PARTNER_GROUP_LABELS[grp]}
                </button>
              )}
            </div>

            {list.length === 0 ? (
              <p className="py-8 px-5 text-sm text-slate-500 text-center">
                Belum ada data mitra untuk {PARTNER_GROUP_LABELS[grp]}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4 w-10">No</th>
                      <th className="py-2.5 px-4">
                        {grp === 'FIDUSIA' ? 'Cabang' : 'Nama Perusahaan (PT)'}
                      </th>
                      {grp !== 'FIDUSIA' && <th className="py-2.5 px-4">Perumahan</th>}
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">Jumlah Debitur</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">Sudah Selesai</th>
                      <th className="py-2.5 px-4">Keterangan</th>
                      <th className="py-2.5 px-4 text-right w-28">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {list.map((p, idx) => {
                      const pItems = workItems.filter((i) => i.partnerId === p.id);
                      const pTotal = sumDebtors(pItems);
                      const pDone = sumCompletedDebtors(pItems);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 text-slate-500 tabular-nums">{idx + 1}</td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {p.companyName}
                            {!p.isActive && <span className="ml-2 text-xs text-slate-400">(nonaktif)</span>}
                          </td>
                          {grp !== 'FIDUSIA' && (
                            <td className="py-3 px-4 text-slate-600">{p.projectName || '—'}</td>
                          )}
                          <td className="py-3 px-4 text-right font-semibold tabular-nums">{pTotal}</td>
                          <td className="py-3 px-4 text-right font-semibold text-emerald-700 tabular-nums">
                            {pDone}
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs">
                            {p.notes || <span className="text-slate-400">Belum ada keterangan</span>}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => (isAdmin ? onEdit(p) : onEditNotes(p))}
                                title={isAdmin ? 'Edit mitra' : 'Ubah keterangan'}
                                className="p-1.5 text-slate-500 hover:text-[#1E3A5F] hover:bg-slate-100 rounded-lg cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => onDelete(p)}
                                  title="Hapus mitra"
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
          </section>
        );
      })}
    </div>
  );
}
