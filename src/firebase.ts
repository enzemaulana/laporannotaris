import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function parseFriendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as FirestoreErrorInfo;
    if (parsed.error) {
      if (parsed.error.includes('Quota exceeded')) {
        return 'Kuota harian database tercapai. Kuota akan direset otomatis besok (tengah malam Pacific).';
      }
      if (parsed.error.toLowerCase().includes('permission') || parsed.error.includes('insufficient')) {
        return 'Akses ditolak. Pastikan akun Anda aktif dan memiliki izin untuk tindakan ini.';
      }
      if (parsed.error.toLowerCase().includes('offline')) {
        return 'Koneksi ke database sedang terputus. Periksa jaringan internet Anda.';
      }
      return parsed.error;
    }
  } catch {
    // plain error string
  }
  if (raw.includes('Quota exceeded')) {
    return 'Kuota harian database tercapai. Kuota akan direset otomatis besok.';
  }
  if (raw.toLowerCase().includes('popup-closed-by-user')) {
    return 'Login dibatalkan sebelum selesai.';
  }
  if (raw.toLowerCase().includes('popup-blocked')) {
    return 'Jendela login Google diblokir browser. Izinkan pop-up lalu coba kembali.';
  }
  return raw || 'Terjadi kesalahan saat memproses permintaan.';
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
