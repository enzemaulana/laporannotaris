import {
  Building2,
  CalendarRange,
  LayoutDashboard,
  LogOut,
  Scale,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { NOTARIS_CATEGORIES, PPAT_CATEGORIES } from '../constants/office';
import type { CategoryKey, NavPage, UserProfile, WorkItem } from '../types/models';
import { sumDebtors } from '../utils/metrics';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  workItems: WorkItem[];
  profile: UserProfile | null;
  isAdmin: boolean;
  officeName: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export function Sidebar({
  activePage,
  onSelectPage,
  workItems,
  profile,
  isAdmin,
  officeName,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const countByCat = (key: CategoryKey) =>
    sumDebtors(workItems.filter((item) => item.categoryKey === key));
  const totalAllDebtors = sumDebtors(workItems);

  const handleNav = (page: NavPage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
      isActive
        ? 'bg-[#1E3A5F] text-white font-medium'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[264px]">
      {/* Brand header */}
      <div className="px-5 py-5 border-b border-slate-200 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[#1E3A5F] mb-1">
            <Scale className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold tracking-wide">Notaris &amp; PPAT</span>
          </div>
          <p className="font-semibold text-[15px] text-slate-900 leading-tight truncate">
            {officeName.replace(/^Notaris\s*&\s*PPAT\s*/i, '') || 'Sonia Alini Asmarani'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="lg:hidden p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <button
            type="button"
            onClick={() => handleNav('DASHBOARD')}
            className={navItemClass(activePage === 'DASHBOARD')}
          >
            <span className="flex items-center gap-2.5 truncate">
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              Dashboard
            </span>
            <span
              className={`text-xs tabular-nums ${
                activePage === 'DASHBOARD' ? 'text-white/80' : 'text-slate-400'
              }`}
            >
              {totalAllDebtors}
            </span>
          </button>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-500">Divisi PPAT</p>
          <div className="space-y-0.5">
            {PPAT_CATEGORIES.map((cat) => {
              const active = activePage === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => handleNav(cat.key)}
                  className={navItemClass(active)}
                >
                  <span className="truncate">{cat.shortLabel}</span>
                  <span
                    className={`text-xs tabular-nums shrink-0 ${
                      active ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    {countByCat(cat.key)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-500">Divisi Notaris</p>
          <div className="space-y-0.5">
            {NOTARIS_CATEGORIES.map((cat) => {
              const active = activePage === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => handleNav(cat.key)}
                  className={navItemClass(active)}
                >
                  <span className="truncate">{cat.shortLabel}</span>
                  <span
                    className={`text-xs tabular-nums shrink-0 ${
                      active ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    {countByCat(cat.key)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-500">Laporan &amp; Master</p>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNav('REKAP')}
              className={navItemClass(activePage === 'REKAP')}
            >
              <span className="flex items-center gap-2.5 truncate">
                <CalendarRange className="w-4 h-4 shrink-0" />
                Rekap &amp; Ekspor
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('PARTNERS')}
              className={navItemClass(activePage === 'PARTNERS')}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Building2 className="w-4 h-4 shrink-0" />
                Master Mitra &amp; PT
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('SETTINGS')}
              className={navItemClass(activePage === 'SETTINGS')}
            >
              <span className="flex items-center gap-2.5 truncate">
                {isAdmin ? <Users className="w-4 h-4 shrink-0" /> : <Settings className="w-4 h-4 shrink-0" />}
                {isAdmin ? 'Pengguna & Pengaturan' : 'Profil Saya'}
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* Account footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70">
        <div className="min-w-0 mb-2.5">
          <p className="text-sm font-medium text-slate-900 truncate">
            {profile?.displayName || 'Pengguna'}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {isAdmin ? 'Admin' : 'Staf'} · {profile?.email || ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden lg:flex lg:shrink-0 sticky top-0 h-screen">{content}</aside>
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
