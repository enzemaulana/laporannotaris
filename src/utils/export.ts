import { CATEGORIES, CATEGORY_MAP, STATUS_MAP } from '../constants/office';
import type { Partner, WorkItem } from '../types/models';
import { getDebtorCount, isBatchDebtorCategory, sumCompletedDebtors, sumDebtors } from './metrics';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = str.replace(/\r?\n/g, ' ');
  if (/[",;]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportWorkItemsToCsv(
  items: WorkItem[],
  partners: Partner[],
  options: {
    title: string;
    periodLabel: string;
    filename: string;
    includePartnerSummary?: boolean;
    includeCategorySummary?: boolean;
  },
): void {
  const lines: string[] = [];
  const totalCount = sumDebtors(items);
  const doneCount = sumCompletedDebtors(items);

  lines.push(escapeCsvCell('NOTARIS & PPAT SONIA ALINI ASMARANI'));
  lines.push(escapeCsvCell(options.title));
  lines.push(`Periode,${escapeCsvCell(options.periodLabel)}`);
  lines.push(`Jumlah Semua Debitur / Pekerjaan,${totalCount}`);
  lines.push(`Sudah Selesai,${doneCount}`);
  lines.push(`Belum Selesai / Proses,${totalCount - doneCount}`);
  lines.push('');

  if (options.includeCategorySummary) {
    lines.push('RINGKASAN PER KATEGORI');
    lines.push('Divisi,Kategori,Jumlah Debitur,Sudah Selesai,Belum Selesai');
    for (const cat of CATEGORIES) {
      const catItems = items.filter((i) => i.categoryKey === cat.key);
      const catTotal = sumDebtors(catItems);
      const catDone = sumCompletedDebtors(catItems);
      lines.push(
        [cat.division, escapeCsvCell(cat.label), catTotal, catDone, catTotal - catDone].join(','),
      );
    }
    lines.push('');
  }

  if (options.includePartnerSummary && partners.length > 0) {
    lines.push('RINGKASAN PER PERUSAHAAN / CABANG');
    lines.push('Kelompok,Nama Perusahaan / Cabang,Perumahan,Jumlah Debitur,Sudah Selesai,Keterangan');
    for (const p of partners) {
      const pItems = items.filter((i) => i.partnerId === p.id);
      const pTotal = sumDebtors(pItems);
      const pDone = sumCompletedDebtors(pItems);
      lines.push(
        [
          escapeCsvCell(CATEGORY_MAP[p.group].label),
          escapeCsvCell(p.companyName),
          escapeCsvCell(p.projectName),
          pTotal,
          pDone,
          escapeCsvCell(p.notes),
        ].join(','),
      );
    }
    lines.push('');
  }

  lines.push('RINCIAN DATA PEKERJAAN & DEBITUR');
  lines.push(
    [
      'No',
      'No. Berkas',
      'Divisi',
      'Kategori',
      'Perusahaan / Cabang',
      'Perumahan',
      'Nama Badan',
      'Nama Debitur / Klien',
      'Jumlah Debitur',
      'Jenis Pekerjaan',
      'Blok / Unit',
      'No. Akta',
      'Tanggal Masuk',
      'Target Selesai',
      'Tanggal Selesai',
      'Status',
      'Prioritas',
      'PIC',
      'Keterangan',
    ].join(','),
  );

  items.forEach((item, index) => {
    lines.push(
      [
        index + 1,
        escapeCsvCell(item.recordNumber),
        item.division,
        escapeCsvCell(CATEGORY_MAP[item.categoryKey]?.label ?? item.categoryKey),
        escapeCsvCell(item.partnerName),
        escapeCsvCell(item.projectName),
        escapeCsvCell(item.entityName),
        escapeCsvCell(isBatchDebtorCategory(item.categoryKey) ? '' : item.clientName),
        getDebtorCount(item),
        escapeCsvCell(item.serviceType),
        escapeCsvCell(item.unitBlock),
        escapeCsvCell(item.deedNumber),
        escapeCsvCell(item.receivedDate),
        escapeCsvCell(item.targetDate),
        escapeCsvCell(item.completedDate),
        escapeCsvCell(STATUS_MAP[item.status]?.label ?? item.status),
        item.priority,
        escapeCsvCell(item.picName),
        escapeCsvCell(item.notes),
      ].join(','),
    );
  });

  // Add UTF-8 BOM so Microsoft Excel reads Indonesian characters cleanly
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, options.filename.endsWith('.csv') ? options.filename : `${options.filename}.csv`);
}

export function exportBackupJson(items: WorkItem[], partners: Partner[], filename: string): void {
  const payload = {
    office: 'Notaris & PPAT Sonia Alini Asmarani',
    exportedAt: new Date().toISOString(),
    counts: {
      partners: partners.length,
      workItems: items.length,
      completedWorkItems: items.filter((i) => i.status === 'SELESAI').length,
    },
    partners,
    workItems: items,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}
