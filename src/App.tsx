import { useCallback, useEffect, useState } from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PartnerNotesModal } from './components/PartnerNotesModal';
import { Sidebar } from './components/Sidebar';
import { ToastProvider, useToast } from './components/Toast';
import { WorkItemModal } from './components/WorkItemModal';
import { DEFAULT_OFFICE_SETTINGS } from './constants/office';
import { AuthProvider, useAuth } from './context/AuthContext';
import { parseFriendlyError } from './firebase';
import { CategoryPage } from './pages/CategoryPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { PartnersPage } from './pages/PartnersPage';
import { PendingPage } from './pages/PendingPage';
import { RecapPage } from './pages/RecapPage';
import { UsersSettingsPage } from './pages/UsersSettingsPage';
import {
  createPartner,
  createWorkItem,
  deletePartner,
  deleteWorkItem,
  getOfficeSettings,
  listPartners,
  listWorkItems,
  quickUpdateWorkItemStatus,
  seedDefaultPartners,
  updatePartnerAdmin,
  updatePartnerNotes,
  updateWorkItem,
} from './services/firestoreService';
import type {
  CategoryKey,
  NavPage,
  OfficeSettings,
  Partner,
  PartnerGroup,
  WorkItem,
  WorkItemInput,
  WorkStatus,
} from './types/models';
import { getTodayISO } from './utils/dates';

function WorkspaceApp() {
  const { authReady, firebaseUser, profile, isAdmin, isActiveMember, authError, signInWithGoogle, logout, refreshProfile } =
    useAuth();
  const { showToast } = useToast();

  const [activePage, setActivePage] = useState<NavPage>('DASHBOARD');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global Month & Year filter (2020–2060)
  const [filterYear, setFilterYear] = useState<number | 'ALL'>('ALL');
  const [filterMonth, setFilterMonth] = useState<number | 'ALL'>('ALL');

  // Data state
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [settings, setSettings] = useState<OfficeSettings>({
    ...DEFAULT_OFFICE_SETTINGS,
    updatedByUid: '',
  });
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [seedingPartners, setSeedingPartners] = useState(false);

  // WorkItem modal state
  const [workModalOpen, setWorkModalOpen] = useState(false);
  const [workModalCategory, setWorkModalCategory] = useState<CategoryKey>('PPAT_PERORANGAN');
  const [workModalPartnerId, setWorkModalPartnerId] = useState<string | undefined>(undefined);
  const [editingWorkItem, setEditingWorkItem] = useState<WorkItem | null>(null);

  // Partner modal state
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [partnerModalMode, setPartnerModalMode] = useState<'notes-only' | 'edit' | 'create'>('notes-only');
  const [partnerDefaultGroup, setPartnerDefaultGroup] = useState<PartnerGroup>('BTN_CONVEN');
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'workItem'; item: WorkItem }
    | { type: 'partner'; partner: Partner }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!authReady || !isActiveMember) return;
    setLoadingData(true);
    setLoadError(null);
    try {
      const [fetchedItems, fetchedPartners, fetchedSettings] = await Promise.all([
        listWorkItems(),
        listPartners(),
        getOfficeSettings(),
      ]);
      setWorkItems(fetchedItems);
      setPartners(fetchedPartners);
      setSettings(fetchedSettings);
    } catch (err) {
      setLoadError(parseFriendlyError(err));
    } finally {
      setLoadingData(false);
    }
  }, [authReady, isActiveMember]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center">
        <p className="text-sm text-slate-600">Memuat sistem...</p>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginPage authError={authError} onSignIn={signInWithGoogle} />;
  }

  if (!isActiveMember) {
    return <PendingPage profile={profile} onRefresh={refreshProfile} onLogout={logout} />;
  }

  const handleOpenAddWork = (category: CategoryKey = 'PPAT_PERORANGAN', partnerId?: string) => {
    setEditingWorkItem(null);
    setWorkModalCategory(category);
    setWorkModalPartnerId(partnerId);
    setWorkModalOpen(true);
  };

  const handleOpenEditWork = (item: WorkItem) => {
    setEditingWorkItem(item);
    setWorkModalCategory(item.categoryKey);
    setWorkModalPartnerId(item.partnerId || undefined);
    setWorkModalOpen(true);
  };

  const handleSaveWorkItem = async (input: WorkItemInput, logNote?: string) => {
    const actor = {
      uid: firebaseUser.uid,
      displayName: profile?.displayName || firebaseUser.email || 'Pengguna',
      isAdmin,
    };
    if (editingWorkItem) {
      await updateWorkItem(editingWorkItem, actor, input, logNote);
      showToast('Data pekerjaan berhasil diperbarui.');
    } else {
      await createWorkItem(actor, input);
      showToast('Data pekerjaan baru berhasil disimpan.');
    }
    const refreshed = await listWorkItems();
    setWorkItems(refreshed);
  };

  const handleQuickStatus = async (item: WorkItem, newStatus: WorkStatus) => {
    try {
      await quickUpdateWorkItemStatus(
        item,
        {
          uid: firebaseUser.uid,
          displayName: profile?.displayName || firebaseUser.email || 'Pengguna',
        },
        newStatus,
        getTodayISO(),
      );
      setWorkItems((prev) =>
        prev.map((w) =>
          w.id === item.id
            ? {
                ...w,
                status: newStatus,
                completedDate: newStatus === 'SELESAI' ? getTodayISO() : w.completedDate,
              }
            : w,
        ),
      );
      showToast('Status pekerjaan diperbarui.');
    } catch (err) {
      showToast(parseFriendlyError(err), 'error');
    }
  };

  const handleSeedPartners = async () => {
    setSeedingPartners(true);
    try {
      const added = await seedDefaultPartners(firebaseUser.uid);
      const refreshed = await listPartners();
      setPartners(refreshed);
      if (added > 0) {
        showToast(`${added} mitra default (BTN Conven, BSN Syariah, FIF) berhasil ditambahkan.`);
      } else {
        showToast('Seluruh 13 mitra default sudah terdaftar.', 'info');
      }
    } catch (err) {
      showToast(parseFriendlyError(err), 'error');
    } finally {
      setSeedingPartners(false);
    }
  };

  const handleSavePartnerNotes = async (partnerId: string, notes: string) => {
    await updatePartnerNotes(partnerId, firebaseUser.uid, notes);
    setPartners((prev) => prev.map((p) => (p.id === partnerId ? { ...p, notes } : p)));
    showToast('Keterangan perusahaan/cabang disimpan.');
  };

  const handleSavePartnerAdmin = async (
    partnerId: string | null,
    data: {
      group: PartnerGroup;
      companyName: string;
      projectName: string;
      notes: string;
      isActive: boolean;
      sortOrder: number;
    },
  ) => {
    if (partnerId) {
      await updatePartnerAdmin(partnerId, firebaseUser.uid, data);
      showToast('Data mitra berhasil diperbarui.');
    } else {
      await createPartner(firebaseUser.uid, data);
      showToast('Mitra baru berhasil ditambahkan.');
    }
    const refreshed = await listPartners();
    setPartners(refreshed);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'workItem') {
        await deleteWorkItem(deleteTarget.item.id);
        setWorkItems((prev) => prev.filter((w) => w.id !== deleteTarget.item.id));
        showToast('Data pekerjaan berhasil dihapus.');
      } else {
        await deletePartner(deleteTarget.partner.id);
        setPartners((prev) => prev.filter((p) => p.id !== deleteTarget.partner.id));
        showToast('Mitra berhasil dihapus.');
      }
      setDeleteTarget(null);
    } catch (err) {
      showToast(parseFriendlyError(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isCategoryPage =
    activePage !== 'DASHBOARD' &&
    activePage !== 'REKAP' &&
    activePage !== 'PARTNERS' &&
    activePage !== 'SETTINGS';

  return (
    <div className="min-h-screen flex bg-[#F7F8FA]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        workItems={workItems}
        profile={profile}
        isAdmin={isAdmin}
        officeName={settings.officeName}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={logout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact mobile top bar */}
        <header className="no-print lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-1.5 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900 truncate">
              {settings.officeName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void fetchAll()}
            aria-label="Muat ulang data"
            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {loadError && (
            <div className="mb-5 px-4 py-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-4">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void fetchAll()}
                className="text-xs font-semibold underline cursor-pointer shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {loadingData && workItems.length === 0 && partners.length === 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl" />
              ))}
            </div>
          ) : activePage === 'DASHBOARD' ? (
            <DashboardPage
              workItems={workItems}
              partners={partners}
              year={filterYear}
              month={filterMonth}
              isAdmin={isAdmin}
              seedingPartners={seedingPartners}
              onYearChange={setFilterYear}
              onMonthChange={setFilterMonth}
              onNavigate={setActivePage}
              onAddNew={(cat) => handleOpenAddWork(cat ?? 'PPAT_PERORANGAN')}
              onSeedPartners={handleSeedPartners}
              onEditPartnerNotes={(partner) => {
                setEditingPartner(partner);
                setPartnerModalMode('notes-only');
                setPartnerModalOpen(true);
              }}
            />
          ) : isCategoryPage ? (
            <CategoryPage
              categoryKey={activePage}
              workItems={workItems}
              partners={partners}
              year={filterYear}
              month={filterMonth}
              isAdmin={isAdmin}
              seedingPartners={seedingPartners}
              onYearChange={setFilterYear}
              onMonthChange={setFilterMonth}
              onAddNew={handleOpenAddWork}
              onEditItem={handleOpenEditWork}
              onDeleteItem={(item) => setDeleteTarget({ type: 'workItem', item })}
              onQuickStatus={handleQuickStatus}
              onEditPartnerNotes={(partner) => {
                setEditingPartner(partner);
                setPartnerModalMode('notes-only');
                setPartnerModalOpen(true);
              }}
              onSeedPartners={handleSeedPartners}
            />
          ) : activePage === 'REKAP' ? (
            <RecapPage
              workItems={workItems}
              partners={partners}
              settings={settings}
              isAdmin={isAdmin}
            />
          ) : activePage === 'PARTNERS' ? (
            <PartnersPage
              partners={partners}
              workItems={workItems}
              isAdmin={isAdmin}
              seeding={seedingPartners}
              onSeedDefaults={handleSeedPartners}
              onCreate={(group) => {
                setEditingPartner(null);
                setPartnerDefaultGroup(group);
                setPartnerModalMode('create');
                setPartnerModalOpen(true);
              }}
              onEdit={(partner) => {
                setEditingPartner(partner);
                setPartnerDefaultGroup(partner.group);
                setPartnerModalMode('edit');
                setPartnerModalOpen(true);
              }}
              onEditNotes={(partner) => {
                setEditingPartner(partner);
                setPartnerDefaultGroup(partner.group);
                setPartnerModalMode('notes-only');
                setPartnerModalOpen(true);
              }}
              onDelete={(partner) => setDeleteTarget({ type: 'partner', partner })}
            />
          ) : (
            <UsersSettingsPage
              profile={profile}
              isAdmin={isAdmin}
              settings={settings}
              workItems={workItems}
              partners={partners}
              onSettingsUpdated={setSettings}
              onProfileUpdated={refreshProfile}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <WorkItemModal
        open={workModalOpen}
        initialCategory={workModalCategory}
        initialPartnerId={workModalPartnerId}
        editingItem={editingWorkItem}
        partners={partners}
        isAdmin={isAdmin}
        defaultPicName={profile?.displayName ?? ''}
        onClose={() => setWorkModalOpen(false)}
        onSave={handleSaveWorkItem}
      />

      <PartnerNotesModal
        open={partnerModalOpen}
        mode={partnerModalMode}
        defaultGroup={partnerDefaultGroup}
        partner={editingPartner}
        onClose={() => setPartnerModalOpen(false)}
        onSaveNotes={handleSavePartnerNotes}
        onSaveAdmin={handleSavePartnerAdmin}
      />

      <ConfirmModal
        open={!!deleteTarget}
        title={deleteTarget?.type === 'partner' ? 'Hapus Mitra / Perusahaan?' : 'Hapus Laporan Pekerjaan?'}
        description={
          deleteTarget?.type === 'partner'
            ? `Mitra "${deleteTarget.partner.companyName}" akan dihapus dari master data. Tindakan ini tidak dapat dibatalkan.`
            : `Data debitur/pekerjaan "${deleteTarget?.item.clientName ?? ''}" akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <WorkspaceApp />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
