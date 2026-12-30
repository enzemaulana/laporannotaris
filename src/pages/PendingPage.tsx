import { Clock, LogOut, RefreshCw } from 'lucide-react';
import type { UserProfile } from '../types/models';

interface PendingPageProps {
  profile: UserProfile | null;
  onRefresh: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function PendingPage({ profile, onRefresh, onLogout }: PendingPageProps) {
  return (
    <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-7 text-center">
        <div className="mx-auto w-11 h-11 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
          <Clock className="w-5 h-5" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">Menunggu Persetujuan Admin</h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Akun <strong>{profile?.email}</strong> telah terdaftar namun belum diaktifkan. Silakan hubungi Admin kantor Notaris &amp; PPAT Sonia Alini Asmarani untuk mengaktifkan hak akses Anda.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Periksa Status
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );
}
