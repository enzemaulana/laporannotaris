import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { PARTNER_GROUP_LABELS } from '../constants/office';
import type { Partner, PartnerGroup } from '../types/models';

interface PartnerNotesModalProps {
  open: boolean;
  mode: 'notes-only' | 'edit' | 'create';
  defaultGroup: PartnerGroup;
  partner: Partner | null;
  onClose: () => void;
  onSaveNotes: (partnerId: string, notes: string) => Promise<void>;
  onSaveAdmin: (
    partnerId: string | null,
    data: {
      group: PartnerGroup;
      companyName: string;
      projectName: string;
      notes: string;
      isActive: boolean;
      sortOrder: number;
    },
  ) => Promise<void>;
}

export function PartnerNotesModal({
  open,
  mode,
  defaultGroup,
  partner,
  onClose,
  onSaveNotes,
  onSaveAdmin,
}: PartnerNotesModalProps) {
  const [group, setGroup] = useState<PartnerGroup>(defaultGroup);
  const [companyName, setCompanyName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [notes, setNotes] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (partner) {
      setGroup(partner.group);
      setCompanyName(partner.companyName);
      setProjectName(partner.projectName);
      setNotes(partner.notes);
      setSortOrder(partner.sortOrder);
      setIsActive(partner.isActive);
    } else {
      setGroup(defaultGroup);
      setCompanyName('');
      setProjectName('');
      setNotes('');
      setSortOrder(10);
      setIsActive(true);
    }
  }, [open, partner, defaultGroup]);

  if (!open) return null;

  const isNotesOnly = mode === 'notes-only';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (isNotesOnly && partner) {
        await onSaveNotes(partner.id, notes);
      } else {
        await onSaveAdmin(partner ? partner.id : null, {
          group,
          companyName,
          projectName,
          notes,
          isActive,
          sortOrder,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data mitra.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] disabled:bg-slate-100';

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <div role="dialog" aria-modal="true" className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {mode === 'create'
                ? 'Tambah Mitra / Perusahaan'
                : mode === 'edit'
                  ? 'Edit Mitra / Perusahaan'
                  : 'Keterangan Perusahaan / Cabang'}
            </h2>
            {partner && (
              <p className="text-xs text-slate-500 mt-0.5">
                {PARTNER_GROUP_LABELS[partner.group]} · {partner.companyName}
                {partner.projectName ? ` (${partner.projectName})` : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          {!isNotesOnly && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Kelompok Layanan</label>
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value as PartnerGroup)}
                  className={inputCls}
                >
                  <option value="BTN_CONVEN">BTN Conven</option>
                  <option value="BSN_SYARIAH">BSN Syariah</option>
                  <option value="FIDUSIA">Fidusia (FIF)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {group === 'FIDUSIA' ? 'Nama Cabang *' : 'Nama Perusahaan (PT) *'}
                </label>
                <input
                  type="text"
                  value={companyName}
                  maxLength={160}
                  required
                  onChange={(e) => setCompanyName(e.target.value)}
                  className={inputCls}
                />
              </div>
              {group !== 'FIDUSIA' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Nama Perumahan</label>
                  <input
                    type="text"
                    value={projectName}
                    maxLength={160}
                    onChange={(e) => setProjectName(e.target.value)}
                    className={inputCls}
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Urutan Tampil</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
                    />
                    Aktif ditampilkan
                  </label>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Keterangan {group === 'FIDUSIA' ? 'Cabang' : 'Perusahaan'}
            </label>
            <textarea
              rows={4}
              value={notes}
              maxLength={2000}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan khusus tingkat perusahaan/cabang, progres PKS/MOU, atau rekap berkas tertunda..."
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
