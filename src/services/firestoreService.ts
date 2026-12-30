import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_OFFICE_SETTINGS, DEFAULT_PARTNERS } from '../constants/office';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  OfficeSettings,
  Partner,
  PartnerGroup,
  ProgressLog,
  UserProfile,
  UserRole,
  WorkItem,
  WorkItemInput,
  WorkStatus,
} from '../types/models';
import { cleanText, validatePartnerInput, validateWorkItemInput } from '../utils/validation';

// ---------- Users ----------

export async function listUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<UserProfile, 'uid'>), uid: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserAccess(
  targetUid: string,
  updates: { displayName: string; role: UserRole; isActive: boolean },
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      displayName: cleanText(updates.displayName, 120),
      role: updates.role,
      isActive: updates.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOwnDisplayName(uid: string, displayName: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanText(displayName, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Partners (BTN Conven, BSN Syariah, Fidusia FIF) ----------

export async function listPartners(): Promise<Partner[]> {
  const path = 'partners';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Partner, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedDefaultPartners(actorUid: string): Promise<number> {
  const path = 'partners';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(200)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const missing = DEFAULT_PARTNERS.filter((seed) => !existingIds.has(seed.id));
    if (missing.length === 0) return 0;

    const batch = writeBatch(db);
    for (const seed of missing) {
      batch.set(doc(db, path, seed.id), {
        group: seed.group,
        companyName: seed.companyName,
        projectName: seed.projectName,
        notes: '',
        isActive: true,
        sortOrder: seed.sortOrder,
        createdByUid: actorUid,
        updatedByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createPartner(
  actorUid: string,
  input: {
    group: PartnerGroup;
    companyName: string;
    projectName: string;
    notes: string;
    sortOrder: number;
  },
): Promise<string> {
  const check = validatePartnerInput(input);
  if (!check.valid) throw new Error(check.error);

  const ref = doc(collection(db, 'partners'));
  const path = `partners/${ref.id}`;
  try {
    await setDoc(ref, {
      group: check.sanitized.group,
      companyName: check.sanitized.companyName,
      projectName: check.sanitized.projectName,
      notes: check.sanitized.notes,
      isActive: true,
      sortOrder: check.sanitized.sortOrder,
      createdByUid: actorUid,
      updatedByUid: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePartnerAdmin(
  partnerId: string,
  actorUid: string,
  input: {
    group: PartnerGroup;
    companyName: string;
    projectName: string;
    notes: string;
    isActive: boolean;
    sortOrder: number;
  },
): Promise<void> {
  const check = validatePartnerInput(input);
  if (!check.valid) throw new Error(check.error);
  const path = `partners/${partnerId}`;
  try {
    await updateDoc(doc(db, 'partners', partnerId), {
      group: check.sanitized.group,
      companyName: check.sanitized.companyName,
      projectName: check.sanitized.projectName,
      notes: check.sanitized.notes,
      isActive: input.isActive,
      sortOrder: check.sanitized.sortOrder,
      updatedByUid: actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePartnerNotes(
  partnerId: string,
  actorUid: string,
  notes: string,
): Promise<void> {
  const path = `partners/${partnerId}`;
  try {
    await updateDoc(doc(db, 'partners', partnerId), {
      notes: cleanText(notes, 2000),
      updatedByUid: actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePartner(partnerId: string): Promise<void> {
  const path = `partners/${partnerId}`;
  try {
    await deleteDoc(doc(db, 'partners', partnerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Work Items ----------

export async function listWorkItems(): Promise<WorkItem[]> {
  const path = 'workItems';
  try {
    const q = query(collection(db, path), orderBy('receivedDate', 'desc'), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<WorkItem, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createWorkItem(
  actor: { uid: string; displayName: string },
  input: WorkItemInput,
): Promise<WorkItem> {
  const check = validateWorkItemInput(input);
  if (!check.valid) throw new Error(check.error);
  const data = check.sanitized;

  const ref = doc(collection(db, 'workItems'));
  const path = `workItems/${ref.id}`;
  const generatedRecordNo =
    data.recordNumber || `REG-${data.reportYear}-${String(data.reportMonth).padStart(2, '0')}-${ref.id.slice(0, 4).toUpperCase()}`;

  try {
    await setDoc(ref, {
      ...data,
      recordNumber: cleanText(generatedRecordNo, 60),
      createdByUid: actor.uid,
      updatedByUid: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Write initial progress log sequentially (rules require parent doc to exist first)
  try {
    const logRef = doc(collection(db, path, 'progressLogs'));
    await setDoc(logRef, {
      statusFrom: '',
      statusTo: data.status,
      note: cleanText(data.notes || 'Berkas dicatat ke sistem.', 1000),
      actorUid: actor.uid,
      actorName: cleanText(actor.displayName || 'Pengguna', 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Progress log create warning:', error);
  }

  return {
    id: ref.id,
    ...data,
    recordNumber: cleanText(generatedRecordNo, 60),
    createdByUid: actor.uid,
    updatedByUid: actor.uid,
  };
}

export async function updateWorkItem(
  existingItem: WorkItem,
  actor: { uid: string; displayName: string; isAdmin: boolean },
  input: WorkItemInput,
  logNote?: string,
): Promise<void> {
  const check = validateWorkItemInput(input);
  if (!check.valid) throw new Error(check.error);
  const data = check.sanitized;
  const path = `workItems/${existingItem.id}`;

  const payload = actor.isAdmin
    ? {
        recordNumber: data.recordNumber,
        division: data.division,
        categoryKey: data.categoryKey,
        partnerId: data.partnerId,
        partnerName: data.partnerName,
        projectName: data.projectName,
        entityName: data.entityName,
        clientName: data.clientName,
        debtorCount: data.debtorCount ?? 0,
        serviceType: data.serviceType,
        unitBlock: data.unitBlock,
        deedNumber: data.deedNumber,
        receivedDate: data.receivedDate,
        reportYear: data.reportYear,
        reportMonth: data.reportMonth,
        targetDate: data.targetDate,
        completedDate: data.completedDate,
        status: data.status,
        priority: data.priority,
        picName: data.picName,
        attachmentUrl: data.attachmentUrl,
        notes: data.notes,
        updatedByUid: actor.uid,
        updatedAt: serverTimestamp(),
      }
    : {
        entityName: data.entityName,
        clientName: data.clientName,
        debtorCount: data.debtorCount ?? 0,
        serviceType: data.serviceType,
        unitBlock: data.unitBlock,
        deedNumber: data.deedNumber,
        receivedDate: data.receivedDate,
        reportYear: data.reportYear,
        reportMonth: data.reportMonth,
        targetDate: data.targetDate,
        completedDate: data.completedDate,
        status: data.status,
        priority: data.priority,
        picName: data.picName,
        attachmentUrl: data.attachmentUrl,
        notes: data.notes,
        updatedByUid: actor.uid,
        updatedAt: serverTimestamp(),
      };

  try {
    await updateDoc(doc(db, 'workItems', existingItem.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  if (existingItem.status !== data.status || (logNote && logNote.trim())) {
    try {
      const logRef = doc(collection(db, path, 'progressLogs'));
      await setDoc(logRef, {
        statusFrom: existingItem.status,
        statusTo: data.status,
        note: cleanText(logNote?.trim() || 'Status pekerjaan diperbarui.', 1000),
        actorUid: actor.uid,
        actorName: cleanText(actor.displayName || 'Pengguna', 120),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn('Progress log update warning:', error);
    }
  }
}

export async function quickUpdateWorkItemStatus(
  item: WorkItem,
  actor: { uid: string; displayName: string },
  newStatus: WorkStatus,
  completedDate: string,
): Promise<void> {
  const path = `workItems/${item.id}`;
  try {
    await updateDoc(doc(db, 'workItems', item.id), {
      status: newStatus,
      completedDate: newStatus === 'SELESAI' ? completedDate : item.completedDate,
      updatedByUid: actor.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  try {
    const logRef = doc(collection(db, path, 'progressLogs'));
    await setDoc(logRef, {
      statusFrom: item.status,
      statusTo: newStatus,
      note: 'Pembaruan status cepat dari tabel.',
      actorUid: actor.uid,
      actorName: cleanText(actor.displayName || 'Pengguna', 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Progress log quick update warning:', error);
  }
}

export async function deleteWorkItem(workId: string): Promise<void> {
  const path = `workItems/${workId}`;
  try {
    await deleteDoc(doc(db, 'workItems', workId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listProgressLogs(workId: string): Promise<ProgressLog[]> {
  const path = `workItems/${workId}/progressLogs`;
  try {
    const q = query(collection(db, 'workItems', workId, 'progressLogs'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<ProgressLog, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------- Office Settings ----------

export async function getOfficeSettings(): Promise<OfficeSettings> {
  const path = 'settings/office';
  try {
    const snap = await getDoc(doc(db, 'settings', 'office'));
    if (!snap.exists()) {
      return {
        ...DEFAULT_OFFICE_SETTINGS,
        updatedByUid: '',
      };
    }
    return snap.data() as OfficeSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveOfficeSettings(
  actorUid: string,
  settings: Omit<OfficeSettings, 'updatedByUid' | 'updatedAt'>,
): Promise<void> {
  const path = 'settings/office';
  try {
    await setDoc(doc(db, 'settings', 'office'), {
      officeName: cleanText(settings.officeName || DEFAULT_OFFICE_SETTINGS.officeName, 160),
      officeSubtitle: cleanText(settings.officeSubtitle, 200),
      city: cleanText(settings.city, 100),
      address: cleanText(settings.address, 400),
      phone: cleanText(settings.phone, 50),
      updatedByUid: actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
