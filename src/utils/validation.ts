import { CATEGORY_MAP, MAX_REPORT_YEAR, MIN_REPORT_YEAR } from '../constants/office';
import type { PartnerGroup, WorkItemInput } from '../types/models';
import { parseDateParts } from './dates';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function cleanText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateUrl(value: string): { valid: boolean; cleaned: string; error?: string } {
  const trimmed = value.trim().slice(0, 500);
  if (!trimmed) return { valid: true, cleaned: '' };
  if (!/^https?:\/\/.+/i.test(trimmed)) {
    return { valid: false, cleaned: trimmed, error: 'Tautan lampiran harus diawali http:// atau https://' };
  }
  return { valid: true, cleaned: trimmed };
}

export function validateWorkItemInput(input: WorkItemInput): {
  valid: boolean;
  error?: string;
  sanitized: WorkItemInput;
} {
  const meta = CATEGORY_MAP[input.categoryKey];
  if (!meta) {
    return { valid: false, error: 'Kategori pekerjaan tidak valid.', sanitized: input };
  }

  const isBatchCount = meta.hasPartners;
  const rawDebtorCount = Math.round(Number(input.debtorCount ?? (isBatchCount ? 0 : 1)));
  const debtorCount = isBatchCount ? rawDebtorCount : 1;

  if (isBatchCount && (!Number.isFinite(rawDebtorCount) || rawDebtorCount < 0 || rawDebtorCount > 100000)) {
    return { valid: false, error: 'Jumlah debitur harus berupa angka antara 0 sampai 100.000.', sanitized: input };
  }

  const partnerNameCleaned = meta.hasPartners ? cleanText(input.partnerName, 160) : '';
  const clientName = isBatchCount
    ? cleanText(`${partnerNameCleaned || meta.label} (${debtorCount} debitur)`, 200)
    : cleanText(input.clientName, 200);
  const entityName = cleanText(input.entityName, 200);
  const serviceType = cleanText(input.serviceType, 160);
  const notes = cleanText(input.notes, 2000);
  const receivedDate = cleanText(input.receivedDate, 10);
  const targetDate = cleanText(input.targetDate, 10);
  const completedDate = cleanText(input.completedDate, 10);
  const urlCheck = validateUrl(input.attachmentUrl);

  if (meta.usesEntityName && !entityName) {
    return { valid: false, error: `${meta.entityLabel ?? 'Nama Badan'} wajib diisi.`, sanitized: input };
  }
  if (!isBatchCount && !clientName) {
    return { valid: false, error: `${meta.clientLabel} wajib diisi.`, sanitized: input };
  }
  if (!serviceType) {
    return { valid: false, error: 'Jenis pekerjaan wajib diisi.', sanitized: input };
  }
  if (meta.hasPartners && !input.partnerId) {
    const label = meta.key === 'FIDUSIA' ? 'Cabang FIF' : 'Perusahaan / Developer';
    return { valid: false, error: `${label} wajib dipilih.`, sanitized: input };
  }
  if (!DATE_PATTERN.test(receivedDate)) {
    return { valid: false, error: 'Format tanggal masuk harus YYYY-MM-DD.', sanitized: input };
  }
  if (targetDate && !DATE_PATTERN.test(targetDate)) {
    return { valid: false, error: 'Format tanggal target harus YYYY-MM-DD.', sanitized: input };
  }
  if (completedDate && !DATE_PATTERN.test(completedDate)) {
    return { valid: false, error: 'Format tanggal selesai harus YYYY-MM-DD.', sanitized: input };
  }
  if (!urlCheck.valid) {
    return { valid: false, error: urlCheck.error, sanitized: input };
  }

  const parts = parseDateParts(receivedDate);
  if (parts.year < MIN_REPORT_YEAR || parts.year > MAX_REPORT_YEAR) {
    return {
      valid: false,
      error: `Tahun laporan harus antara ${MIN_REPORT_YEAR} sampai ${MAX_REPORT_YEAR}.`,
      sanitized: input,
    };
  }

  const sanitized: WorkItemInput = {
    recordNumber: cleanText(input.recordNumber, 60),
    division: meta.division,
    categoryKey: meta.key,
    partnerId: meta.hasPartners ? cleanText(input.partnerId, 128) : '',
    partnerName: partnerNameCleaned,
    projectName: meta.hasPartners ? cleanText(input.projectName, 160) : '',
    entityName: meta.usesEntityName ? entityName : '',
    clientName,
    debtorCount,
    serviceType,
    unitBlock: cleanText(input.unitBlock, 80),
    deedNumber: cleanText(input.deedNumber, 80),
    receivedDate,
    reportYear: parts.year,
    reportMonth: parts.month,
    targetDate,
    completedDate: input.status === 'SELESAI' ? completedDate || receivedDate : completedDate,
    status: input.status,
    priority: input.priority === 'PRIORITAS' ? 'PRIORITAS' : 'NORMAL',
    picName: cleanText(input.picName, 120),
    attachmentUrl: urlCheck.cleaned,
    notes,
  };

  return { valid: true, sanitized };
}

export function validatePartnerInput(input: {
  group: PartnerGroup;
  companyName: string;
  projectName: string;
  notes: string;
  sortOrder: number;
}): { valid: boolean; error?: string; sanitized: typeof input } {
  const companyName = cleanText(input.companyName, 160);
  const projectName = cleanText(input.projectName, 160);
  const notes = cleanText(input.notes, 2000);
  const sortOrder = Math.max(0, Math.min(10000, Math.round(Number(input.sortOrder) || 0)));

  if (!companyName) {
    return { valid: false, error: 'Nama perusahaan / cabang wajib diisi.', sanitized: input };
  }
  return {
    valid: true,
    sanitized: {
      group: input.group,
      companyName,
      projectName,
      notes,
      sortOrder,
    },
  };
}
