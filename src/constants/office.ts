import type { CategoryKey, Division, OfficeSettings, PartnerGroup, WorkStatus } from '../types/models';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ahmadmaulana1994@gmail.com';

export const MIN_REPORT_YEAR = 2020;
export const MAX_REPORT_YEAR = 2060;

export const REPORT_YEARS: number[] = Array.from(
  { length: MAX_REPORT_YEAR - MIN_REPORT_YEAR + 1 },
  (_, idx) => MIN_REPORT_YEAR + idx,
);

export const INDONESIAN_MONTHS: { value: number; label: string; short: string }[] = [
  { value: 1, label: 'Januari', short: 'Jan' },
  { value: 2, label: 'Februari', short: 'Feb' },
  { value: 3, label: 'Maret', short: 'Mar' },
  { value: 4, label: 'April', short: 'Apr' },
  { value: 5, label: 'Mei', short: 'Mei' },
  { value: 6, label: 'Juni', short: 'Jun' },
  { value: 7, label: 'Juli', short: 'Jul' },
  { value: 8, label: 'Agustus', short: 'Agu' },
  { value: 9, label: 'September', short: 'Sep' },
  { value: 10, label: 'Oktober', short: 'Okt' },
  { value: 11, label: 'November', short: 'Nov' },
  { value: 12, label: 'Desember', short: 'Des' },
];

export interface CategoryMeta {
  key: CategoryKey;
  division: Division;
  label: string;
  shortLabel: string;
  description: string;
  hasPartners: boolean;
  partnerGroup?: PartnerGroup;
  usesEntityName: boolean;
  serviceSuggestions: string[];
  clientLabel: string;
  entityLabel?: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    key: 'PPAT_PERORANGAN',
    division: 'PPAT',
    label: 'PPAT Perorangan',
    shortLabel: 'PPAT Perorangan',
    description: 'Catatan seluruh debitur perorangan beserta jenis pekerjaan dan keterangan.',
    hasPartners: false,
    usesEntityName: false,
    clientLabel: 'Nama Debitur',
    serviceSuggestions: ['AJB', 'APHT', 'SKMHT', 'Balik Nama', 'Hibah', 'Waris', 'Tukar Menukar', 'Roya', 'Peningkatan Hak'],
  },
  {
    key: 'BTN_CONVEN',
    division: 'PPAT',
    label: 'BTN Conven',
    shortLabel: 'BTN Conven',
    description: 'Laporan jumlah debitur KPR BTN Konvensional berdasarkan perusahaan developer dan perumahan.',
    hasPartners: true,
    partnerGroup: 'BTN_CONVEN',
    usesEntityName: false,
    clientLabel: 'Jumlah Debitur',
    serviceSuggestions: ['Akad KPR & AJB', 'AJB', 'APHT', 'SKMHT', 'Cover Note', 'Roya', 'Balik Nama'],
  },
  {
    key: 'BSN_SYARIAH',
    division: 'PPAT',
    label: 'BSN Syariah',
    shortLabel: 'BSN Syariah',
    description: 'Laporan jumlah debitur pembiayaan BSN Syariah berdasarkan perusahaan developer dan perumahan.',
    hasPartners: true,
    partnerGroup: 'BSN_SYARIAH',
    usesEntityName: false,
    clientLabel: 'Jumlah Debitur',
    serviceSuggestions: ['Akad Pembiayaan & AJB', 'AJB', 'APHT', 'SKMHT', 'Cover Note', 'Roya', 'Balik Nama'],
  },
  {
    key: 'FIDUSIA',
    division: 'NOTARIS',
    label: 'Fidusia',
    shortLabel: 'Fidusia',
    description: 'Laporan jumlah debitur dan akta jaminan fidusia cabang FIF Pandeglang dan FIF Rangkas.',
    hasPartners: true,
    partnerGroup: 'FIDUSIA',
    usesEntityName: false,
    clientLabel: 'Jumlah Debitur',
    serviceSuggestions: ['Akta Jaminan Fidusia', 'Pendaftaran Fidusia AHU', 'Perubahan Fidusia', 'Penghapusan / Roya Fidusia'],
  },
  {
    key: 'PT',
    division: 'NOTARIS',
    label: 'PT',
    shortLabel: 'PT',
    description: 'Pendirian, perubahan anggaran dasar, RUPS, dan akta Perseroan Terbatas.',
    hasPartners: false,
    usesEntityName: true,
    clientLabel: 'Nama Debitur / Penghadap',
    entityLabel: 'Nama Badan (PT)',
    serviceSuggestions: ['Pendirian PT', 'Perubahan Anggaran Dasar', 'Akta RUPS', 'Perubahan Direksi/Komisaris', 'Pembubaran PT'],
  },
  {
    key: 'CV',
    division: 'NOTARIS',
    label: 'CV',
    shortLabel: 'CV',
    description: 'Pendirian, perubahan, dan akta Persekutuan Komanditer (CV).',
    hasPartners: false,
    usesEntityName: true,
    clientLabel: 'Nama Debitur / Penghadap',
    entityLabel: 'Nama Badan (CV)',
    serviceSuggestions: ['Pendirian CV', 'Perubahan CV', 'Pendaftaran SABU', 'Pembubaran CV'],
  },
  {
    key: 'YAYASAN',
    division: 'NOTARIS',
    label: 'Yayasan',
    shortLabel: 'Yayasan',
    description: 'Pendirian, perubahan pengurus, dan akta Yayasan.',
    hasPartners: false,
    usesEntityName: true,
    clientLabel: 'Nama Debitur / Penghadap',
    entityLabel: 'Nama Badan (Yayasan)',
    serviceSuggestions: ['Pendirian Yayasan', 'Perubahan Pengurus/Pembina', 'Perubahan Anggaran Dasar Yayasan'],
  },
  {
    key: 'PT_PERORANGAN',
    division: 'NOTARIS',
    label: 'PT Perorangan',
    shortLabel: 'PT Perorangan',
    description: 'Pendaftaran, perubahan, dan pendampingan dokumen PT Perorangan.',
    hasPartners: false,
    usesEntityName: true,
    clientLabel: 'Nama Debitur / Pemilik',
    entityLabel: 'Nama Badan (PT Perorangan)',
    serviceSuggestions: ['Pendirian PT Perorangan', 'Perubahan Data PT Perorangan', 'Pengurusan NIB/NPWP', 'Pembubaran PT Perorangan'],
  },
  {
    key: 'LAINNYA',
    division: 'NOTARIS',
    label: 'Lainnya',
    shortLabel: 'Lainnya',
    description: 'Pekerjaan kenotariatan lainnya seperti perjanjian, surat kuasa, legalisasi, dan waarmerking.',
    hasPartners: false,
    usesEntityName: true,
    clientLabel: 'Nama Debitur / Klien',
    entityLabel: 'Nama Badan / Instansi',
    serviceSuggestions: ['Legalisasi', 'Waarmerking', 'Surat Kuasa', 'Perjanjian Kerjasama', 'Perjanjian Sewa', 'Keterangan Waris'],
  },
];

export const CATEGORY_MAP: Record<CategoryKey, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<CategoryKey, CategoryMeta>,
);

export const PPAT_CATEGORIES = CATEGORIES.filter((c) => c.division === 'PPAT');
export const NOTARIS_CATEGORIES = CATEGORIES.filter((c) => c.division === 'NOTARIS');

export interface StatusMeta {
  value: WorkStatus;
  label: string;
  textClass: string;
  bgClass: string;
  isTerminal: boolean;
}

export const WORK_STATUSES: StatusMeta[] = [
  { value: 'BERKAS_MASUK', label: 'Berkas Masuk', textClass: 'text-slate-700', bgClass: 'bg-slate-100', isTerminal: false },
  { value: 'PENGECEKAN', label: 'Pengecekan', textClass: 'text-sky-800', bgClass: 'bg-sky-50', isTerminal: false },
  { value: 'PAJAK', label: 'Validasi Pajak', textClass: 'text-amber-800', bgClass: 'bg-amber-50', isTerminal: false },
  { value: 'AKAD_TTD', label: 'Akad / TTD', textClass: 'text-indigo-800', bgClass: 'bg-indigo-50', isTerminal: false },
  { value: 'PROSES_BPN', label: 'Proses BPN / AHU', textClass: 'text-blue-800', bgClass: 'bg-blue-50', isTerminal: false },
  { value: 'MENUNGGU_BANK', label: 'Menunggu Bank / Mitra', textClass: 'text-orange-800', bgClass: 'bg-orange-50', isTerminal: false },
  { value: 'SELESAI', label: 'Selesai', textClass: 'text-emerald-800', bgClass: 'bg-emerald-50', isTerminal: true },
  { value: 'TERTUNDA', label: 'Tertunda', textClass: 'text-amber-900', bgClass: 'bg-amber-100', isTerminal: false },
  { value: 'BATAL', label: 'Batal', textClass: 'text-rose-800', bgClass: 'bg-rose-50', isTerminal: true },
];

export const STATUS_MAP: Record<WorkStatus, StatusMeta> = WORK_STATUSES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<WorkStatus, StatusMeta>,
);

export interface DefaultPartnerSeed {
  id: string;
  group: PartnerGroup;
  companyName: string;
  projectName: string;
  sortOrder: number;
}

export const DEFAULT_PARTNERS: DefaultPartnerSeed[] = [
  // BTN Conven (6 PT)
  { id: 'btn_dwi_berkah_mandiri', group: 'BTN_CONVEN', companyName: 'PT. DWI BERKAH MANDIRI', projectName: 'GRIYA OTENG RESIDENCE', sortOrder: 1 },
  { id: 'btn_qualita_indo_perkasa', group: 'BTN_CONVEN', companyName: 'PT. QUALITA INDO PERKASA', projectName: 'KOTA RANGKAS BARU', sortOrder: 2 },
  { id: 'btn_rafqi_putra_pratama', group: 'BTN_CONVEN', companyName: 'PT. RAFQI PUTRA PRATAMA', projectName: 'RIVERA VILLAGE', sortOrder: 3 },
  { id: 'btn_curahangufi_sejahtera', group: 'BTN_CONVEN', companyName: 'PT. CURAHANGUFI SEJAHTERA', projectName: 'PESONA INDAH MALINGPING', sortOrder: 4 },
  { id: 'btn_buana_karya_sejati', group: 'BTN_CONVEN', companyName: 'PT. BUANA KARYA SEJATI', projectName: 'KEMBANG ELOK', sortOrder: 5 },
  { id: 'btn_prima_land', group: 'BTN_CONVEN', companyName: 'PT. PRIMA LAND', projectName: 'PRIMALAND REGENCY', sortOrder: 6 },

  // BSN Syariah (5 PT)
  { id: 'bsn_dwi_berkah', group: 'BSN_SYARIAH', companyName: 'PT. Dwi Berkah', projectName: 'Griya Oteng Residence', sortOrder: 1 },
  { id: 'bsn_qualita_indo_perkasa', group: 'BSN_SYARIAH', companyName: 'PT. Qualita Indo Perkasa', projectName: 'Kota Rangkas Baru', sortOrder: 2 },
  { id: 'bsn_buana_karya_sejati', group: 'BSN_SYARIAH', companyName: 'PT. Buana Karya Sejati', projectName: 'Kembang Elok', sortOrder: 3 },
  { id: 'bsn_bareno_niathis', group: 'BSN_SYARIAH', companyName: 'PT. Bareno Niathis Contruktion', projectName: 'Griya Kalimaya', sortOrder: 4 },
  { id: 'bsn_tiara_winangun', group: 'BSN_SYARIAH', companyName: 'PT. Tiara Winangun Persada', projectName: 'Tiara Regency', sortOrder: 5 },

  // Fidusia (2 cabang FIF)
  { id: 'fidusia_fif_pandeglang', group: 'FIDUSIA', companyName: 'FIF Pandeglang', projectName: '', sortOrder: 1 },
  { id: 'fidusia_fif_rangkas', group: 'FIDUSIA', companyName: 'FIF Rangkas', projectName: '', sortOrder: 2 },
];

export const DEFAULT_OFFICE_SETTINGS: Omit<OfficeSettings, 'updatedByUid' | 'updatedAt'> = {
  officeName: 'Notaris & PPAT Sonia Alini Asmarani',
  officeSubtitle: 'Sistem Laporan Kerjaan & Monitoring Debitur',
  city: 'Lebak / Pandeglang',
  address: '',
  phone: '',
};

export const PARTNER_GROUP_LABELS: Record<PartnerGroup, string> = {
  BTN_CONVEN: 'BTN Conven',
  BSN_SYARIAH: 'BSN Syariah',
  FIDUSIA: 'Fidusia',
};
