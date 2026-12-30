export type UserRole = 'admin' | 'staff' | 'pending';

export type Division = 'PPAT' | 'NOTARIS';

export type PartnerGroup = 'BTN_CONVEN' | 'BSN_SYARIAH' | 'FIDUSIA';

export type CategoryKey =
  | 'PPAT_PERORANGAN'
  | 'BTN_CONVEN'
  | 'BSN_SYARIAH'
  | 'FIDUSIA'
  | 'PT'
  | 'CV'
  | 'YAYASAN'
  | 'PT_PERORANGAN'
  | 'LAINNYA';

export type WorkStatus =
  | 'BERKAS_MASUK'
  | 'PENGECEKAN'
  | 'PAJAK'
  | 'AKAD_TTD'
  | 'PROSES_BPN'
  | 'MENUNGGU_BANK'
  | 'SELESAI'
  | 'TERTUNDA'
  | 'BATAL';

export type WorkPriority = 'NORMAL' | 'PRIORITAS';

export type RecapMode = 'HARIAN' | 'MINGGUAN' | 'BULANAN' | 'TAHUNAN';

export type NavPage =
  | 'DASHBOARD'
  | CategoryKey
  | 'REKAP'
  | 'PARTNERS'
  | 'SETTINGS';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Partner {
  id: string;
  group: PartnerGroup;
  companyName: string;
  projectName: string;
  notes: string;
  isActive: boolean;
  sortOrder: number;
  createdByUid: string;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkItem {
  id: string;
  recordNumber: string;
  division: Division;
  categoryKey: CategoryKey;
  partnerId: string;
  partnerName: string;
  projectName: string;
  entityName: string;
  clientName: string;
  debtorCount?: number;
  serviceType: string;
  unitBlock: string;
  deedNumber: string;
  receivedDate: string; // YYYY-MM-DD
  reportYear: number; // 2020..2060
  reportMonth: number; // 1..12
  targetDate: string; // '' or YYYY-MM-DD
  completedDate: string; // '' or YYYY-MM-DD
  status: WorkStatus;
  priority: WorkPriority;
  picName: string;
  attachmentUrl: string;
  notes: string;
  createdByUid: string;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type WorkItemInput = Omit<WorkItem, 'id' | 'createdByUid' | 'updatedByUid' | 'createdAt' | 'updatedAt'>;

export interface ProgressLog {
  id: string;
  statusFrom: string;
  statusTo: WorkStatus;
  note: string;
  actorUid: string;
  actorName: string;
  createdAt?: unknown;
}

export interface OfficeSettings {
  officeName: string;
  officeSubtitle: string;
  city: string;
  address: string;
  phone: string;
  updatedByUid: string;
  updatedAt?: unknown;
}
