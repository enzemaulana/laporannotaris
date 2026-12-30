import React, { useEffect, useMemo, useState } from 'react';
import { History, X } from 'lucide-react';
import { CATEGORIES, CATEGORY_MAP, MAX_REPORT_YEAR, MIN_REPORT_YEAR, STATUS_MAP, WORK_STATUSES } from '../constants/office';
import type {
  CategoryKey,
  Partner,
  ProgressLog,
  WorkItem,
  WorkItemInput,
  WorkPriority,
  WorkStatus,
} from '../types/models';
import { formatDateID, getTodayISO, parseDateParts } from '../utils/dates';
import { listProgressLogs } from '../services/firestoreService';
import { isBatchDebtorCategory } from '../utils/metrics';

interface WorkItemModalProps {
  open: boolean;
  initialCategory: CategoryKey;
  initialPartnerId?: string;
  editingItem: WorkItem | null;
  partners: Partner[];
  isAdmin: boolean;
  defaultPicName: string;
  onClose: () => void;
  onSave: (input: WorkItemInput, logNote?: string) => Promise<void>;
}

export function WorkItemModal({
  open,
  initialCategory,
  initialPartnerId = '',
  editingItem,
  partners,
  isAdmin,
  defaultPicName,
  onClose,
  onSave,
}: WorkItemModalProps) {
  const [categoryKey, setCategoryKey] = useState<CategoryKey>(initialCategory);
  const [partnerId, setPartnerId] = useState<string>(initialPartnerId);
  const [entityName, setEntityName] = useState('');
  const [clientName, setClientName] = useState('');
  const [debtorCount, setDebtorCount] = useState<string>('');
  const [serviceType, setServiceType] = useState('');
  const [unitBlock, setUnitBlock] = useState('');
  const [deedNumber, setDeedNumber] = useState('');
  const [recordNumber, setRecordNumber] = useState('');
  const [receivedDate, setReceivedDate] = useState(getTodayISO());
  const [targetDate, setTargetDate] = useState('');
  const [completedDate, setCompletedDate] = useState('');
  const [status, setStatus] = useState<WorkStatus>('BERKAS_MASUK');
  const [priority, setPriority] = useState<WorkPriority>('NORMAL');
  const [picName, setPicName] = useState(defaultPicName);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [logNote, setLogNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [logs, setLogs] = useState<ProgressLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const meta = CATEGORY_MAP[categoryKey];
  const isLockedForStaff = !!editingItem && !isAdmin && STATUS_MAP[editingItem.status].isTerminal;

  const eligiblePartners = useMemo(() => {
    if (!meta.hasPartners || !meta.partnerGroup) return [];
    return partners
      .filter((p) => p.group === meta.partnerGroup && (p.isActive || p.id === editingItem?.partnerId))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [meta.hasPartners, meta.partnerGroup, partners, editingItem?.partnerId]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setLogNote('');

    if (editingItem) {
      setCategoryKey(editingItem.categoryKey);
      setPartnerId(editingItem.partnerId);
      setEntityName(editingItem.entityName);
      setClientName(editingItem.clientName);
      setDebtorCount(
        isBatchDebtorCategory(editingItem.categoryKey)
          ? editingItem.debtorCount !== undefined
            ? String(Math.max(0, Math.round(Number(editingItem.debtorCount) || 0)))
            : ''
          : '',
      );
      setServiceType(editingItem.serviceType);
      setUnitBlock(editingItem.unitBlock);
      setDeedNumber(editingItem.deedNumber);
      setRecordNumber(editingItem.recordNumber);
      setReceivedDate(editingItem.receivedDate);
      setTargetDate(editingItem.targetDate);
      setCompletedDate(editingItem.completedDate);
      setStatus(editingItem.status);
      setPriority(editingItem.priority);
      setPicName(editingItem.picName);
      setAttachmentUrl(editingItem.attachmentUrl);
      setNotes(editingItem.notes);

      setLoadingLogs(true);
      listProgressLogs(editingItem.id)
        .then(setLogs)
        .catch(() => setLogs([]))
        .finally(() => setLoadingLogs(false));
    } else {
      const catMeta = CATEGORY_MAP[initialCategory];
      const defaultPartners = catMeta.hasPartners
        ? partners.filter((p) => p.group === catMeta.partnerGroup && p.isActive)
        : [];
      setCategoryKey(initialCategory);
      setPartnerId(initialPartnerId || defaultPartners[0]?.id || '');
      setEntityName('');
      setClientName('');
      setDebtorCount('');
      setServiceType(catMeta.serviceSuggestions[0] ?? '');
      setUnitBlock('');
      setDeedNumber('');
      setRecordNumber('');
      setReceivedDate(getTodayISO());
      setTargetDate('');
      setCompletedDate('');
      setStatus('BERKAS_MASUK');
      setPriority('NORMAL');
      setPicName(defaultPicName);
      setAttachmentUrl('');
      setNotes('');
      setLogs([]);
    }
  }, [open, editingItem, initialCategory, initialPartnerId, partners, defaultPicName]);

  if (!open) return null;

  const handleCategoryChange = (nextKey: CategoryKey) => {
    const nextMeta = CATEGORY_MAP[nextKey];
    setCategoryKey(nextKey);
    if (nextMeta.hasPartners) {
      const first = partners.find((p) => p.group === nextMeta.partnerGroup && p.isActive);
      setPartnerId(first?.id ?? '');
    } else {
      setPartnerId('');
    }
    if (!editingItem) {
      setServiceType(nextMeta.serviceSuggestions[0] ?? '');
      setDebtorCount('');
    } else if (editingItem.categoryKey !== nextKey) {
      setDebtorCount('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedForStaff) return;
    setError(null);
    setSaving(true);

    const selectedPartner = meta.hasPartners ? partners.find((p) => p.id === partnerId) : undefined;
    const parts = parseDateParts(receivedDate);

    if (meta.hasPartners && debtorCount.trim() === '') {
      setError('Jumlah debitur wajib diisi (bisa dimulai dari angka 0).');
      setSaving(false);
      return;
    }

    const parsedDebtorCount = meta.hasPartners ? Math.max(0, Math.round(Number(debtorCount))) : 1;
    if (meta.hasPartners && (!Number.isFinite(parsedDebtorCount) || parsedDebtorCount > 100000)) {
      setError('Jumlah debitur harus berupa angka antara 0 sampai 100.000.');
      setSaving(false);
      return;
    }

    try {
      await onSave(
        {
          recordNumber,
          division: meta.division,
          categoryKey,
          partnerId: meta.hasPartners ? partnerId : '',
          partnerName: selectedPartner?.companyName ?? '',
          projectName: selectedPartner?.projectName ?? '',
          entityName: meta.usesEntityName ? entityName : '',
          clientName: meta.hasPartners
            ? `${selectedPartner?.companyName ?? meta.label} (${parsedDebtorCount} debitur)`
            : clientName,
          debtorCount: parsedDebtorCount,
          serviceType,
          unitBlock,
          deedNumber,
          receivedDate,
          reportYear: parts.year,
          reportMonth: parts.month,
          targetDate,
          completedDate: status === 'SELESAI' ? completedDate || getTodayISO() : completedDate,
          status,
          priority,
          picName,
          attachmentUrl,
          notes,
        },
        logNote,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] disabled:bg-slate-100 disabled:text-slate-500';
  const labelCls = 'block text-xs font-medium text-slate-700 mb-1.5';

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl my-auto overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {editingItem ? `Edit Data — ${meta.label}` : `Tambah Data — ${meta.label}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Divisi {meta.division} · {meta.description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {isLockedForStaff && (
            <div className="px-4 py-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg">
              Berkas ini sudah berstatus <strong>{STATUS_MAP[editingItem.status].label}</strong>. Untuk keamanan arsip, hanya Admin yang dapat mengubah atau membuka kembali berkas yang sudah selesai/batal.
            </div>
          )}

          {error && (
            <div className="px-4 py-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          {/* Category switcher (enabled on create or for admin) */}
          {(!editingItem || isAdmin) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Kategori Pekerjaan</label>
                <select
                  value={categoryKey}
                  onChange={(e) => handleCategoryChange(e.target.value as CategoryKey)}
                  className={inputCls}
                >
                  <optgroup label="Divisi PPAT">
                    {CATEGORIES.filter((c) => c.division === 'PPAT').map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Divisi Notaris">
                    {CATEGORIES.filter((c) => c.division === 'NOTARIS').map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label className={labelCls}>No. Berkas Internal (opsional)</label>
                <input
                  type="text"
                  value={recordNumber}
                  maxLength={60}
                  onChange={(e) => setRecordNumber(e.target.value)}
                  placeholder="Otomatis jika dikosongkan"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {/* Partner selection for BTN Conven, BSN Syariah, Fidusia */}
          {meta.hasPartners && (
            <div>
              <label className={labelCls}>
                {meta.key === 'FIDUSIA' ? 'Cabang FIF *' : 'Perusahaan / Developer & Perumahan *'}
              </label>
              {eligiblePartners.length === 0 ? (
                <div className="px-3 py-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
                  Belum ada data mitra/perusahaan aktif untuk {meta.label}. Tambahkan melalui menu Master Mitra &amp; PT terlebih dahulu.
                </div>
              ) : (
                <select
                  value={partnerId}
                  onChange={(e) => setPartnerId(e.target.value)}
                  disabled={!!editingItem && !isAdmin}
                  required
                  className={inputCls}
                >
                  <option value="">-- Pilih {meta.key === 'FIDUSIA' ? 'Cabang FIF' : 'Perusahaan'} --</option>
                  {eligiblePartners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.companyName}
                      {p.projectName ? ` (${p.projectName})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Core Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {meta.usesEntityName && (
              <div className="sm:col-span-2">
                <label className={labelCls}>{meta.entityLabel ?? 'Nama Badan'} *</label>
                <input
                  type="text"
                  value={entityName}
                  maxLength={200}
                  disabled={isLockedForStaff}
                  onChange={(e) => setEntityName(e.target.value)}
                  placeholder={`Contoh: ${
                    meta.key === 'CV'
                      ? 'CV. Maju Bersama'
                      : meta.key === 'YAYASAN'
                        ? 'Yayasan Harapan Bangsa'
                        : meta.key === 'PT_PERORANGAN'
                          ? 'PT. Karya Mandiri Perorangan'
                          : 'PT. Contoh Sejahtera'
                  }`}
                  required
                  className={inputCls}
                />
              </div>
            )}

            {meta.hasPartners ? (
              <div>
                <label className={labelCls}>
                  Jumlah Debitur ({meta.key === 'FIDUSIA' ? 'Cabang Ini' : 'Perusahaan Ini'}) *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    step={1}
                    autoComplete="off"
                    inputMode="numeric"
                    list={`debtor-count-options-${categoryKey}`}
                    value={debtorCount}
                    disabled={isLockedForStaff}
                    onChange={(e) => setDebtorCount(e.target.value)}
                    required
                    className={`${inputCls} tabular-nums font-medium`}
                  />
                  <select
                    aria-label="Pilih angka jumlah debitur"
                    disabled={isLockedForStaff}
                    value={
                      [...Array.from({ length: 101 }, (_, i) => String(i)), '150', '200', '250', '300', '500'].includes(
                        debtorCount.trim(),
                      )
                        ? debtorCount.trim()
                        : ''
                    }
                    onChange={(e) => {
                      if (e.target.value !== '') setDebtorCount(e.target.value);
                    }}
                    className="w-28 shrink-0 px-2.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] tabular-nums cursor-pointer disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    <option value="">Pilih</option>
                    {Array.from({ length: 101 }, (_, i) => (
                      <option key={i} value={String(i)}>
                        {i}
                      </option>
                    ))}
                    <option value="150">150</option>
                    <option value="200">200</option>
                    <option value="250">250</option>
                    <option value="300">300</option>
                    <option value="500">500</option>
                  </select>
                </div>
                <datalist id={`debtor-count-options-${categoryKey}`}>
                  {[0, 1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 500].map((num) => (
                    <option key={num} value={num} />
                  ))}
                </datalist>
                {!isLockedForStaff && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {['0', '1', '5', '10', '20', '25', '50', '100'].map((preset) => {
                      const active = debtorCount.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDebtorCount(preset)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors tabular-nums cursor-pointer ${
                            active
                              ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className={labelCls}>{meta.clientLabel} *</label>
                <input
                  type="text"
                  value={clientName}
                  maxLength={200}
                  disabled={isLockedForStaff}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  required
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label className={labelCls}>Jenis Pekerjaan *</label>
              <input
                type="text"
                list={`service-options-${categoryKey}`}
                value={serviceType}
                maxLength={160}
                disabled={isLockedForStaff}
                onChange={(e) => setServiceType(e.target.value)}
                placeholder="Pilih atau ketik jenis pekerjaan"
                required
                className={inputCls}
              />
              <datalist id={`service-options-${categoryKey}`}>
                {meta.serviceSuggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Keterangan (prominent primary field as requested) */}
          <div>
            <label className={labelCls}>Keterangan</label>
            <textarea
              rows={3}
              value={notes}
              maxLength={2000}
              disabled={isLockedForStaff}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan progres, kelengkapan berkas, atau keterangan tambahan..."
              className={inputCls}
            />
          </div>

          {/* Status & Dates (supporting up to 2060) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Status Pekerjaan</label>
              <select
                value={status}
                disabled={isLockedForStaff}
                onChange={(e) => {
                  const next = e.target.value as WorkStatus;
                  setStatus(next);
                  if (next === 'SELESAI' && !completedDate) {
                    setCompletedDate(getTodayISO());
                  }
                }}
                className={inputCls}
              >
                {WORK_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>Tanggal Masuk (2020–2060) *</label>
              <input
                type="date"
                min={`${MIN_REPORT_YEAR}-01-01`}
                max={`${MAX_REPORT_YEAR}-12-31`}
                value={receivedDate}
                disabled={isLockedForStaff}
                onChange={(e) => setReceivedDate(e.target.value)}
                required
                className={`${inputCls} tabular-nums`}
              />
            </div>

            <div>
              <label className={labelCls}>
                {status === 'SELESAI' ? 'Tanggal Selesai' : 'Target Selesai (opsional)'}
              </label>
              <input
                type="date"
                min={`${MIN_REPORT_YEAR}-01-01`}
                max={`${MAX_REPORT_YEAR}-12-31`}
                value={status === 'SELESAI' ? completedDate : targetDate}
                disabled={isLockedForStaff}
                onChange={(e) =>
                  status === 'SELESAI' ? setCompletedDate(e.target.value) : setTargetDate(e.target.value)
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          {/* Optional extra details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            {(categoryKey === 'BTN_CONVEN' || categoryKey === 'BSN_SYARIAH') && (
              <div>
                <label className={labelCls}>Blok / Unit Rumah</label>
                <input
                  type="text"
                  value={unitBlock}
                  maxLength={80}
                  disabled={isLockedForStaff}
                  onChange={(e) => setUnitBlock(e.target.value)}
                  placeholder="Contoh: Blok B2 / No. 14"
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label className={labelCls}>No. Akta (opsional)</label>
              <input
                type="text"
                value={deedNumber}
                maxLength={80}
                disabled={isLockedForStaff}
                onChange={(e) => setDeedNumber(e.target.value)}
                placeholder="Nomor akta resmi"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>PIC Staf</label>
              <input
                type="text"
                value={picName}
                maxLength={120}
                disabled={isLockedForStaff}
                onChange={(e) => setPicName(e.target.value)}
                placeholder="Nama staf penanggung jawab"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Prioritas</label>
              <select
                value={priority}
                disabled={isLockedForStaff}
                onChange={(e) => setPriority(e.target.value as WorkPriority)}
                className={inputCls}
              >
                <option value="NORMAL">Normal</option>
                <option value="PRIORITAS">Prioritas</option>
              </select>
            </div>

            <div className={categoryKey === 'BTN_CONVEN' || categoryKey === 'BSN_SYARIAH' ? 'sm:col-span-2' : 'sm:col-span-3'}>
              <label className={labelCls}>Tautan Lampiran Dokumen (opsional, Google Drive)</label>
              <input
                type="url"
                value={attachmentUrl}
                maxLength={500}
                disabled={isLockedForStaff}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className={inputCls}
              />
            </div>
          </div>

          {editingItem && !isLockedForStaff && (
            <div>
              <label className={labelCls}>Catatan Riwayat Perubahan (opsional)</label>
              <input
                type="text"
                value={logNote}
                maxLength={1000}
                onChange={(e) => setLogNote(e.target.value)}
                placeholder="Contoh: Berkas sudah validasi BPHTB, siap akad."
                className={inputCls}
              />
            </div>
          )}

          {/* Progress log history when editing */}
          {editingItem && (
            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2.5">
                <History className="w-3.5 h-3.5" />
                Riwayat Progres Berkas
              </div>
              {loadingLogs ? (
                <p className="text-xs text-slate-500">Memuat riwayat...</p>
              ) : logs.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada catatan riwayat.</p>
              ) : (
                <ul className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {logs.map((log) => (
                    <li key={log.id} className="text-xs text-slate-600 border-b border-slate-100 pb-2 last:border-b-0">
                      <div className="flex items-center justify-between gap-2 text-slate-900 font-medium">
                        <span>
                          {log.statusFrom ? `${STATUS_MAP[log.statusFrom as WorkStatus]?.label ?? log.statusFrom} → ` : ''}
                          {STATUS_MAP[log.statusTo]?.label ?? log.statusTo}
                        </span>
                        <span className="text-slate-400 font-normal">{log.actorName}</span>
                      </div>
                      {log.note && <p className="mt-0.5 text-slate-600">{log.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-slate-400 mt-2">
                Tanggal masuk tercatat: {formatDateID(editingItem.receivedDate)}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            {!isLockedForStaff && (
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Data'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
