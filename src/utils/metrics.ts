import type { CategoryKey, WorkItem } from '../types/models';

export function isBatchDebtorCategory(categoryKey: CategoryKey): boolean {
  return categoryKey === 'BTN_CONVEN' || categoryKey === 'BSN_SYARIAH' || categoryKey === 'FIDUSIA';
}

export function getDebtorCount(item: WorkItem): number {
  if (isBatchDebtorCategory(item.categoryKey)) {
    const num = Math.round(Number(item.debtorCount));
    return Number.isFinite(num) && num >= 1 ? num : 1;
  }
  return 1;
}

export function sumDebtors(items: WorkItem[]): number {
  return items.reduce((acc, item) => acc + getDebtorCount(item), 0);
}

export function sumCompletedDebtors(items: WorkItem[]): number {
  return items.reduce((acc, item) => acc + (item.status === 'SELESAI' ? getDebtorCount(item) : 0), 0);
}

export function sumActiveDebtors(items: WorkItem[]): number {
  return items.reduce(
    (acc, item) => acc + (item.status !== 'SELESAI' && item.status !== 'BATAL' ? getDebtorCount(item) : 0),
    0,
  );
}
