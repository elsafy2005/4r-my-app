import { initializeApp, SDK_VERSION } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  PopupRedirectResolver,
  signInWithPopup,
  signOut as firebaseSignOut
} from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestore();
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

interface ResolverInstanceLike {
  _shouldInitProactively: boolean;
  _initialize(authInternal: unknown): Promise<unknown>;
  _openPopup(
    authInternal: unknown,
    provider: unknown,
    authType: string,
    eventId?: string
  ): Promise<{ window: Window | null; associatedEvent: string | null; close: () => void }>;
}

type ResolverConstructor = new () => ResolverInstanceLike;

const BaseResolver = browserPopupRedirectResolver as unknown as ResolverConstructor;

let pendingPopupWindow: Window | null = null;

function createAuthError(code: string, message: string): Error & { code: string } {
  const err = new Error(message) as Error & { code: string };
  err.code = code;
  return err;
}

class SyncWindowPopupResolver extends BaseResolver {
  override async _initialize(authInternal: unknown): Promise<unknown> {
    const win = pendingPopupWindow;
    let pollTimer: number | undefined;
    let timeoutTimer: number | undefined;

    try {
      return await Promise.race([
        super._initialize(authInternal),
        new Promise<never>((_, reject) => {
          timeoutTimer = window.setTimeout(() => {
            reject(createAuthError('auth/network-request-failed', 'Auth init timeout'));
          }, 15000);

          if (win) {
            pollTimer = window.setInterval(() => {
              try {
                if (win.closed) {
                  reject(createAuthError('auth/popup-closed-by-user', 'Popup closed by user'));
                }
              } catch {
                // ignore cross-origin check errors
              }
            }, 300);
          }
        })
      ]);
    } catch (err) {
      const self = this as unknown as { eventManagers?: Record<string, unknown> };
      if (self.eventManagers) {
        self.eventManagers = {};
      }
      throw err;
    } finally {
      if (timeoutTimer !== undefined) window.clearTimeout(timeoutTimer);
      if (pollTimer !== undefined) window.clearInterval(pollTimer);
    }
  }

  override async _openPopup(
    authInternal: unknown,
    provider: unknown,
    authType: string,
    eventId?: string
  ): Promise<{ window: Window | null; associatedEvent: string | null; close: () => void }> {
    const win = pendingPopupWindow;
    pendingPopupWindow = null;

    if (win) {
      let isClosed = false;
      try {
        isClosed = win.closed;
      } catch {
        isClosed = false;
      }
      if (isClosed) {
        throw createAuthError('auth/popup-closed-by-user', 'Popup closed by user');
      }

      const internal = authInternal as {
        config?: { apiKey?: string; authDomain?: string };
        name?: string;
        languageCode?: string | null;
      };
      const apiKey = internal?.config?.apiKey;
      const authDomain = internal?.config?.authDomain;

      if (apiKey && authDomain) {
        const params = new URLSearchParams({
          apiKey,
          appName: internal.name || '[DEFAULT]',
          authType,
          redirectUrl: window.location.href,
          v: SDK_VERSION,
          eventId: eventId || '',
          providerId: 'google.com',
          customParameters: JSON.stringify({ prompt: 'select_account' })
        });
        if (internal.languageCode) {
          params.set('hl', internal.languageCode);
        }
        const handlerUrl = `https://${authDomain}/__/auth/handler?${params.toString()}`;
        win.location.replace(handlerUrl);
        return {
          window: win,
          associatedEvent: null,
          close: () => {
            try {
              win.close();
            } catch {
              // ignore
            }
          }
        };
      }
    }

    return super._openPopup(authInternal, provider, authType, eventId);
  }
}

function isMobileOrIOSBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
}

function writePopupLoadingPage(win: Window): void {
  try {
    win.document.open();
    win.document.write(
      '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تسجيل الدخول — 4R</title></head><body style="margin:0;background:#0A101F;color:#F1F5F9;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px"><div style="max-width:320px"><div style="font-size:22px;font-weight:800;color:#22D3EE;margin-bottom:8px">متجر 4R</div><div style="font-size:14px;color:#94A3B8;line-height:1.7">جاري فتح صفحة تسجيل الدخول بحساب Google...</div></div></body></html>'
    );
    win.document.close();
  } catch {
    // ignore if browser restricts writing to about:blank document
  }
}

let activeSignInPromise: Promise<void> | null = null;

export function signInWithGoogle(): Promise<void> {
  if (activeSignInPromise) {
    return activeSignInPromise;
  }

  // Open popup window synchronously inside the user tap so iOS Safari / Chrome iOS never block it
  let preWin: Window | null = null;
  if (typeof window !== 'undefined') {
    if (isMobileOrIOSBrowser()) {
      preWin = window.open('', '_blank');
    } else {
      const width = 500;
      const height = 600;
      const left = Math.max(0, Math.round((window.screen.availWidth - width) / 2));
      const top = Math.max(0, Math.round((window.screen.availHeight - height) / 2));
      preWin = window.open(
        '',
        '4r_google_auth',
        `width=${width},height=${height},left=${left},top=${top},location=yes,resizable=yes,scrollbars=yes`
      );
    }

    if (!preWin) {
      return Promise.reject(createAuthError('auth/popup-blocked', 'Popup blocked by browser'));
    }

    writePopupLoadingPage(preWin);
    pendingPopupWindow = preWin;
  }

  activeSignInPromise = (async () => {
    await signInWithPopup(
      auth,
      googleProvider,
      SyncWindowPopupResolver as unknown as PopupRedirectResolver
    );
  })().finally(() => {
    if (pendingPopupWindow) {
      try {
        pendingPopupWindow.close();
      } catch {
        // ignore
      }
      pendingPopupWindow = null;
    }
    activeSignInPromise = null;
  });

  return activeSignInPromise;
}

export function formatAuthErrorAr(error: unknown): string | null {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  const combined = `${code} ${msg}`.toLowerCase();

  if (combined.includes('popup-closed-by-user') || combined.includes('cancelled-popup-request')) {
    return null;
  }
  if (combined.includes('popup-blocked')) {
    return 'متصفح الآيفون منع نافذة تسجيل الدخول — فعّل السماح بالنوافذ المنبثقة في إعدادات Safari أو اضغط السماح عند ظهوره';
  }
  if (combined.includes('network-request-failed')) {
    return 'الاتصال بخدمة Google بطيء أو محجوب حالياً، تأكد من الشبكة أو افتح المتجر في Safari وحاول مرة أخرى';
  }
  if (combined.includes('unauthorized-domain')) {
    return 'هذا النطاق غير مفعّل في إعدادات تسجيل الدخول على Firebase';
  }
  return 'تعذر تسجيل الدخول بحساب Google، حاول مرة أخرى';
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}
