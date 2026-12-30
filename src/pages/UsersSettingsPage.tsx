import React, { useEffect, useState } from 'react';
import { FileJson, Save, ShieldCheck } from 'lucide-react';
import type { OfficeSettings, Partner, UserProfile, UserRole, WorkItem } from '../types/models';
import { getTodayISO } from '../utils/dates';
import { exportBackupJson } from '../utils/export';
import { listUsers, saveOfficeSettings, updateOwnDisplayName, updateUserAccess } from '../services/firestoreService';
import { useToast } from '../components/Toast';
import { parseFriendlyError } from '../firebase';

interface UsersSettingsPageProps {
  profile: UserProfile | null;
  isAdmin: boolean;
  settings: OfficeSettings;
  workItems: WorkItem[];
  partners: Partner[];
  onSettingsUpdated: (next: OfficeSettings) => void;
  onProfileUpdated: () => Promise<void>;
}

export function UsersSettingsPage({
  profile,
  isAdmin,
  settings,
  workItems,
  partners,
  onSettingsUpdated,
  onProfileUpdated,
}: UsersSettingsPageProps) {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [savingName, setSavingName] = useState(false);

  const [officeName, setOfficeName] = useState(settings.officeName);
  const [officeSubtitle, setOfficeSubtitle] = useState(settings.officeSubtitle);
  const [city, setCity] = useState(settings.city);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? '');
  }, [profile?.displayName]);

  useEffect(() => {
    setOfficeName(settings.officeName);
    setOfficeSubtitle(settings.officeSubtitle);
    setCity(settings.city);
    setAddress(settings.address);
    setPhone(settings.phone);
  }, [settings]);

  useEffect(() => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    listUsers()
      .then(setUsers)
      .catch((err) => showToast(parseFriendlyError(err), 'error'))
      .finally(() => setLoadingUsers(false));
  }, [isAdmin, showToast]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingName(true);
    try {
      await updateOwnDisplayName(profile.uid, displayName);
      await onProfileUpdated();
      showToast('Nama profil berhasil diperbarui.');
    } catch (err) {
      showToast(parseFriendlyError(err), 'error');
    } finally {
      setSavingName(false);
    }
  };

  const handleUserChange = async (
    target: UserProfile,
    nextRole: UserRole,
    nextActive: boolean,
  ) => {
    try {
      await updateUserAccess(target.uid, {
        displayName: target.displayName,
        role: nextRole,
        isActive: nextActive,
      });
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: nextRole, isActive: nextActive } : u)),
      );
      showToast(`Akses ${target.displayName} diperbarui.`);
    } catch (err) {
      showToast(parseFriendlyError(err), 'error');
    }
  };

  const handleSaveOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingSettings(true);
    try {
      await saveOfficeSettings(profile.uid, {
        officeName,
        officeSubtitle,
        city,
        address,
        phone,
      });
      onSettingsUpdated({
        officeName,
        officeSubtitle,
        city,
        address,
        phone,
        updatedByUid: profile.uid,
      });
      showToast('Pengaturan kop kantor berhasil disimpan.');
    } catch (err) {
      showToast(parseFriendlyError(err), 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isAdmin ? 'Pengguna & Pengaturan Kantor' : 'Profil Saya'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Kelola nama tampilan, hak akses staf kantor, dan kop laporan PDF/cetak.
        </p>
      </div>

      {/* Own profile */}
      <form onSubmit={handleSaveName} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Profil Akun Aktif</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Nama Tampilan</label>
            <input
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Email &amp; Peran</label>
            <input
              type="text"
              readOnly
              value={`${profile?.email ?? ''} (${isAdmin ? 'Admin' : 'Staf'})`}
              className={`${inputCls} bg-slate-50 text-slate-600`}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingName}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingName ? 'Menyimpan...' : 'Simpan Nama'}
          </button>
        </div>
      </form>

      {/* Admin only sections */}
      {isAdmin && (
        <>
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#1E3A5F]" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Manajemen Pengguna &amp; Hak Akses</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Akun Google baru otomatis berstatus Pending hingga Anda aktifkan sebagai Staf atau Admin.
                </p>
              </div>
            </div>

            {loadingUsers ? (
              <p className="p-6 text-sm text-slate-500">Memuat daftar pengguna...</p>
            ) : users.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Belum ada pengguna lain yang masuk.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Nama</th>
                      <th className="py-2.5 px-4">Email</th>
                      <th className="py-2.5 px-4">Peran (Role)</th>
                      <th className="py-2.5 px-4">Status Akun</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => {
                      const isSelf = u.uid === profile?.uid;
                      return (
                        <tr key={u.uid}>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {u.displayName}
                            {isSelf && <span className="ml-1.5 text-xs text-slate-400">(Anda)</span>}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{u.email}</td>
                          <td className="py-3 px-4">
                            <select
                              disabled={isSelf}
                              value={u.role}
                              onChange={(e) => {
                                const nextRole = e.target.value as UserRole;
                                const nextActive = nextRole === 'pending' ? false : u.isActive || true;
                                void handleUserChange(u, nextRole, nextActive);
                              }}
                              className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md cursor-pointer disabled:bg-slate-100"
                            >
                              <option value="pending">Pending</option>
                              <option value="staff">Staf</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                disabled={isSelf}
                                checked={u.isActive}
                                onChange={(e) => void handleUserChange(u, u.role, e.target.checked)}
                                className="rounded border-slate-300 text-[#1E3A5F]"
                              />
                              {u.isActive ? 'Aktif' : 'Nonaktif'}
                            </label>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <form onSubmit={handleSaveOffice} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Pengaturan Kop Cetak Laporan Kantor</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Nama Kantor</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={officeName}
                  onChange={(e) => setOfficeName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Subjudul Kop Laporan</label>
                <input
                  type="text"
                  maxLength={200}
                  value={officeSubtitle}
                  onChange={(e) => setOfficeSubtitle(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Kota / Kabupaten</label>
                <input
                  type="text"
                  maxLength={100}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Telepon</label>
                <input
                  type="text"
                  maxLength={50}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Alamat Lengkap</label>
                <input
                  type="text"
                  maxLength={400}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </div>
          </form>

          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Backup Data Kantor (JSON)</h2>
              <p className="text-xs text-slate-500 mt-1">
                Sinkronisasi cloud bukan pengganti backup. Unduh arsip rutin ({workItems.length} berkas &amp; {partners.length} mitra) ke komputer atau Google Drive kantor.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportBackupJson(workItems, partners, `backup-notaris-ppat-${getTodayISO()}.json`)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <FileJson className="w-4 h-4" />
              Unduh Backup
            </button>
          </section>
        </>
      )}
    </div>
  );
}
