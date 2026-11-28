import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  UserCredential
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'ar';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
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
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  const message = JSON.stringify(errInfo);
  console.error('Firestore Error: ', message);
  throw new Error(message);
}

export function isPermissionDeniedError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes('permission-denied') || msg.includes('insufficient permissions');
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function getFirebaseAuthCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    return String((error as { code?: unknown }).code ?? '');
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const match = msg.match(/auth\/[a-z0-9-]+/i);
  return match ? match[0] : '';
}

export function formatAuthErrorAr(error: unknown): { shouldIgnore: boolean; message: string } {
  const code = getFirebaseAuthCode(error);
  console.error('Google Sign-In failed:', code, error);

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return { shouldIgnore: true, message: '' };
  }
  if (code === 'auth/popup-blocked') {
    return {
      shouldIgnore: false,
      message: isInIframe()
        ? 'المتصفح منع نافذة تسجيل الدخول داخل المعاينة — اسمح بالنوافذ المنبثقة أو افتح الرابط في نافذة مستقلة'
        : 'المتصفح منع نافذة تسجيل الدخول (Pop-up) — اسمح بالنوافذ المنبثقة وحاول مرة أخرى'
    };
  }
  if (code === 'auth/unauthorized-domain') {
    return {
      shouldIgnore: false,
      message: `هذا النطاق (${window.location.hostname}) غير مضاف في النطاقات المسموحة بـ Firebase Auth`
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      shouldIgnore: false,
      message: 'تسجيل الدخول بحساب Google غير مفعّل في إعدادات Firebase Authentication'
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      shouldIgnore: false,
      message: 'تعذر الاتصال بخوادم Google — تحقق من الإنترنت ثم حاول مرة أخرى'
    };
  }
  if (code === 'auth/web-storage-unsupported' || code === 'auth/internal-error') {
    return {
      shouldIgnore: false,
      message: isInIframe()
        ? 'المتصفح حظر ملفات تعريف الارتباط داخل الإطار — افتح رابط المتجر مباشرة في Safari أو Chrome'
        : `تعذر إتمام تسجيل الدخول (${code}) — تأكد من تفعيل ملفات تعريف الارتباط وحاول مرة أخرى`
    };
  }
  return {
    shouldIgnore: false,
    message: code
      ? `تعذر تسجيل الدخول بحساب Google (${code})`
      : 'تعذر تسجيل الدخول بحساب Google، حاول مرة أخرى'
  };
}

export async function completeGoogleRedirectSignIn(): Promise<UserCredential | null> {
  try {
    return await getRedirectResult(auth);
  } catch (err) {
    console.error('Redirect sign-in result error:', err);
    return null;
  }
}

export async function signInWithGoogle(): Promise<void> {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error) {
    const code = getFirebaseAuthCode(error);
    const canFallbackToRedirect =
      !isInIframe() &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported');

    if (canFallbackToRedirect) {
      await signInWithRedirect(auth, googleProvider);
      return;
    }
    throw error;
  }
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}
