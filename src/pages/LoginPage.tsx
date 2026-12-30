import { useState } from 'react';
import { Scale } from 'lucide-react';

interface LoginPageProps {
  authError: string | null;
  onSignIn: () => Promise<void>;
}

export function LoginPage({ authError, onSignIn }: LoginPageProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-center gap-2.5 text-[#1E3A5F] mb-5">
          <div className="w-9 h-9 rounded-lg bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold">Sistem Laporan Kerjaan</span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-snug">
          Notaris &amp; PPAT Sonia Alini Asmarani
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Kelola laporan pekerjaan PPAT (Perorangan, BTN Conven, BSN Syariah) dan Notaris (Fidusia FIF, PT, CV, Yayasan, PT Perorangan, Lainnya) secara terpusat.
        </p>

        {authError && (
          <div className="mt-5 px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={handleClick}
          disabled={loading}
          className="mt-6 w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#FFFFFF"
              d="M21.35 11.1H12v2.9h5.35c-.23 1.5-1.76 4.4-5.35 4.4-3.22 0-5.85-2.66-5.85-5.95S8.78 6.5 12 6.5c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.96 14.55 3 12 3 7.03 3 3 7.03 3 12s4.03 9 9 9c5.2 0 8.65-3.65 8.65-8.8 0-.59-.06-1.04-.15-1.1z"
            />
          </svg>
          {loading ? 'Menghubungkan...' : 'Masuk dengan Google'}
        </button>

        <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
          Akses dibatasi untuk staf kantor yang terdaftar dan telah diaktifkan oleh Administrator.
        </div>
      </div>
    </div>
  );
}
